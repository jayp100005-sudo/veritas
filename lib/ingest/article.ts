import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import http from "node:http";
import type { ClientRequest } from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import { ApiError } from "@/lib/api/errors";
import { digest, withDeduplication } from "@/lib/api/controls";
import { resolvePublicAddress, validatePublicUrl } from "@/lib/ingest/ssrf";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8_000;
const MIN_ARTICLE_CHARS = 40;

export type IngestedArticle = {
  url: string;
  title: string;
  text: string;
  domain: string;
  publishedAt: string | null;
};

type FetchResult = {
  status: number;
  location?: string;
  contentType: string;
  body: Buffer;
};

function requestOnce(
  url: URL,
  pinnedAddress: string,
  timeoutMs: number,
): Promise<FetchResult> {
  const transport = url.protocol === "https:" ? https : http;
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  return new Promise((resolve, reject) => {
    let settled = false;
    let length = 0;
    const chunks: Buffer[] = [];
    const timers: { request?: ReturnType<typeof setTimeout> } = {};
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      if (timers.request) clearTimeout(timers.request);
      callback();
    };
    const request: ClientRequest = transport.request(
      {
        protocol: url.protocol,
        hostname: pinnedAddress,
        port: url.port || undefined,
        path: `${url.pathname}${url.search}`,
        method: "GET",
        servername:
          url.protocol === "https:" && !isIP(hostname) ? hostname : undefined,
        headers: {
          Host: url.host,
          "User-Agent": "VeritasArticleReader/1.0",
          Accept: "text/html,text/plain;q=0.9",
          "Accept-Encoding": "identity",
        },
        maxHeaderSize: 16 * 1024,
      },
      (response) => {
        const status = response.statusCode ?? 502;
        const location = response.headers.location;
        const contentType = response.headers["content-type"] ?? "";
        if ([301, 302, 303, 307, 308].includes(status) && location) {
          response.resume();
          finish(() =>
            resolve({ status, location, contentType, body: Buffer.alloc(0) }),
          );
          return;
        }
        if ([401, 402, 403, 451].includes(status)) {
          response.resume();
          finish(() =>
            reject(
              new ApiError(
                "ARTICLE_PAYWALLED",
                "This article appears to be paywalled or access-restricted.",
                422,
              ),
            ),
          );
          return;
        }
        if (status < 200 || status >= 300) {
          response.resume();
          finish(() =>
            reject(
              new ApiError(
                "ARTICLE_UNREACHABLE",
                "The article page could not be reached successfully.",
                502,
              ),
            ),
          );
          return;
        }
        if (!/^(text\/html|text\/plain)(?:;|$)/i.test(contentType)) {
          response.resume();
          finish(() =>
            reject(
              new ApiError(
                "ARTICLE_UNSUPPORTED_CONTENT",
                "The URL did not return an HTML or plain text article.",
                415,
              ),
            ),
          );
          return;
        }
        if (
          response.headers["content-encoding"] &&
          response.headers["content-encoding"] !== "identity"
        ) {
          response.resume();
          finish(() =>
            reject(
              new ApiError(
                "ARTICLE_UNSUPPORTED_ENCODING",
                "The article page used an unsupported compressed response.",
                415,
              ),
            ),
          );
          return;
        }
        response.on("data", (chunk: Buffer) => {
          length += chunk.length;
          if (length > MAX_BYTES) {
            response.destroy();
            finish(() =>
              reject(
                new ApiError(
                  "ARTICLE_TOO_LARGE",
                  "The article page exceeds the 2 MB extraction limit.",
                  413,
                ),
              ),
            );
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () =>
          finish(() =>
            resolve({ status, contentType, body: Buffer.concat(chunks) }),
          ),
        );
        response.on("error", (error) => finish(() => reject(error)));
      },
    );
    timers.request = setTimeout(
      () =>
        request.destroy(
          new ApiError(
            "ARTICLE_FETCH_TIMEOUT",
            "Fetching the article took too long.",
            504,
          ),
        ),
      timeoutMs,
    );
    request.on("error", (error) => finish(() => reject(error)));
    request.end();
  });
}

function publishDate(document: Document): string | null {
  const normalizeDate = (value: string | null | undefined) => {
    if (!value) return null;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp)
      ? new Date(timestamp).toISOString()
      : null;
  };
  const selectors = [
    'meta[property="article:published_time"]',
    'meta[name="datePublished"]',
    'meta[name="pubdate"]',
    'meta[name="publish-date"]',
    'meta[itemprop="datePublished"]',
    "time[datetime]",
  ];
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    const value =
      element?.getAttribute("content") ?? element?.getAttribute("datetime");
    const normalized = normalizeDate(value);
    if (normalized) return normalized;
  }
  for (const element of document.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    try {
      const data: unknown = JSON.parse(element.textContent ?? "null");
      const candidates = Array.isArray(data) ? data : [data];
      const stack = [...candidates];
      while (stack.length > 0) {
        const candidate = stack.pop();
        if (!candidate || typeof candidate !== "object") continue;
        const record = candidate as Record<string, unknown>;
        const normalized = normalizeDate(
          typeof record.datePublished === "string"
            ? record.datePublished
            : undefined,
        );
        if (normalized) return normalized;
        const graph = record["@graph"];
        if (Array.isArray(graph)) stack.push(...graph);
        else if (graph && typeof graph === "object") stack.push(graph);
      }
    } catch {
      // Ignore malformed structured metadata and continue with other date sources.
    }
  }
  return null;
}

function isPaywallText(value: string): boolean {
  return /(?:subscribe to (?:continue|read|unlock)|subscriber[- ]only|subscription required|sign in to read|premium content|article is behind a paywall|access to this article is restricted)/i.test(
    value,
  );
}

function decodeBody(body: Buffer, contentType: string): string {
  const charset = /charset=([^;\s]+)/i
    .exec(contentType)?.[1]
    ?.replace(/["']/g, "")
    .toLowerCase();
  const encoding = ["utf8", "utf-8", "latin1", "ascii", "utf16le"].includes(
    charset ?? "",
  )
    ? charset === "utf-8"
      ? "utf8"
      : (charset as BufferEncoding)
    : "utf8";
  return body.toString(encoding);
}

export function parseArticleHtml(
  html: string,
  url: string,
  contentType = "text/html; charset=utf-8",
): IngestedArticle {
  const normalizedUrl = validatePublicUrl(url);
  if (/text\/plain/i.test(contentType)) {
    const text = html.replace(/\s+/g, " ").trim();
    if (text.length < MIN_ARTICLE_CHARS)
      throw new ApiError(
        "ARTICLE_EMPTY",
        "No readable article content was found on this page.",
        422,
      );
    return {
      url: normalizedUrl.href,
      title: "",
      text: text.slice(0, 1_000_000),
      domain: normalizedUrl.hostname.toLowerCase(),
      publishedAt: null,
    };
  }

  const dom = new JSDOM(html, { url: normalizedUrl.href });
  try {
    const document = dom.window.document;
    const date = publishDate(document);
    const fallbackTitle =
      document
        .querySelector('meta[property="og:title"]')
        ?.getAttribute("content") ?? document.title;
    const parsed = new Readability(document).parse();
    const text = parsed?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (text.length < 300 && isPaywallText(document.body.textContent ?? ""))
      throw new ApiError(
        "ARTICLE_PAYWALLED",
        "This article appears to be paywalled or access-restricted.",
        422,
      );
    if (text.length < MIN_ARTICLE_CHARS) {
      throw new ApiError(
        "ARTICLE_EMPTY",
        "No readable article content was found on this page.",
        422,
      );
    }
    return {
      url: normalizedUrl.href,
      title: (parsed?.title || fallbackTitle || "").replace(/\s+/g, " ").trim(),
      text: text.slice(0, 1_000_000),
      domain: normalizedUrl.hostname.toLowerCase(),
      publishedAt: date,
    };
  } finally {
    dom.window.close();
  }
}

async function fetchArticle(value: string): Promise<IngestedArticle> {
  const deadline = Date.now() + TIMEOUT_MS;
  let url = validatePublicUrl(value);
  for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
    const remaining = deadline - Date.now();
    if (remaining <= 0)
      throw new ApiError(
        "ARTICLE_FETCH_TIMEOUT",
        "Fetching the article took too long.",
        504,
      );
    const address = await resolvePublicAddress(
      url.hostname.replace(/^\[|\]$/g, ""),
      remaining,
    );
    const result = await requestOnce(url, address, deadline - Date.now());
    if (result.location) {
      if (redirect === MAX_REDIRECTS)
        throw new ApiError(
          "ARTICLE_TOO_MANY_REDIRECTS",
          "The article URL redirected too many times.",
          422,
        );
      url = validatePublicUrl(new URL(result.location, url).href);
      continue;
    }
    return parseArticleHtml(
      decodeBody(result.body, result.contentType),
      url.href,
      result.contentType,
    );
  }
  throw new ApiError(
    "ARTICLE_TOO_MANY_REDIRECTS",
    "The article URL redirected too many times.",
    422,
  );
}

export function ingestArticleUrl(value: string): Promise<IngestedArticle> {
  const url = validatePublicUrl(value);
  return withDeduplication(`ingest:${digest(url.href)}`, async () => {
    try {
      return await fetchArticle(url.href);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        "ARTICLE_UNREACHABLE",
        "The article page could not be reached. Check the URL and try again.",
        502,
      );
    }
  });
}

export async function extractArticleText(
  value: string,
): Promise<{ text: string; finalUrl: string }> {
  const article = await ingestArticleUrl(value);
  return { text: article.text, finalUrl: article.url };
}
