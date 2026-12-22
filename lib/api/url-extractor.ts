import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import { ApiError } from "@/lib/api/errors";
import { digest, withDeduplication } from "@/lib/api/controls";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 2;
const REQUEST_TIMEOUT_MS = 12_000;

function isPrivateAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    const parts = address.split(".").map(Number);
    const [a, b] = parts;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a! >= 224 ||
      (a === 100 && b! >= 64 && b! <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b! >= 16 && b! <= 31) ||
      (a === 192 && (b === 0 || b === 168)) ||
      (a === 198 && (b === 18 || b === 19 || b === 51)) ||
      (a === 203 && b === 0 && parts[2] === 113)
    );
  }
  if (version === 6) {
    const normalized = address.toLowerCase().split("%", 1)[0]!;
    if (normalized.startsWith("::ffff:"))
      return isPrivateAddress(normalized.slice(7));
    return (
      normalized === "::" ||
      normalized === "::1" ||
      normalized.startsWith("::") ||
      normalized.startsWith("fc") ||
      normalized.startsWith("fd") ||
      normalized.startsWith("fe8") ||
      normalized.startsWith("fe9") ||
      normalized.startsWith("fea") ||
      normalized.startsWith("feb") ||
      normalized.startsWith("ff") ||
      normalized.startsWith("2001:db8:") ||
      normalized.startsWith("2002:") ||
      normalized.startsWith("2001:0:") ||
      normalized.startsWith("64:ff9b:")
    );
  }
  return true;
}

export function validatePublicUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ApiError("INVALID_URL", "Enter a valid article URL.", 400);
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new ApiError(
      "INVALID_URL",
      "Only public HTTP or HTTPS article URLs are supported.",
      400,
    );
  if (
    url.port &&
    !(
      (url.protocol === "http:" && url.port === "80") ||
      (url.protocol === "https:" && url.port === "443")
    )
  )
    throw new ApiError(
      "URL_NOT_ALLOWED",
      "Article URLs must use the standard HTTP or HTTPS port.",
      400,
    );
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    (isIP(hostname) && isPrivateAddress(hostname))
  )
    throw new ApiError(
      "URL_NOT_ALLOWED",
      "This URL points to a local or restricted network address.",
      400,
    );
  url.hash = "";
  return url;
}

async function resolvePublic(hostname: string): Promise<string> {
  if (isIP(hostname)) return hostname;
  let records: Awaited<ReturnType<typeof dns.lookup>>[];
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    records = await Promise.race([
      dns.lookup(hostname, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new ApiError(
                "URL_LOOKUP_TIMEOUT",
                "The article host lookup timed out.",
                504,
              ),
            ),
          5_000,
        );
      }),
    ]);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      "URL_LOOKUP_FAILED",
      "The article host could not be resolved.",
      400,
    );
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (
    !records.length ||
    records.some((record) => isPrivateAddress(record.address))
  )
    throw new ApiError(
      "URL_NOT_ALLOWED",
      "The article host resolves to a local or restricted network address.",
      400,
    );
  return records[0]!.address;
}

function requestOnce(
  url: URL,
  pinnedAddress: string,
): Promise<{
  status: number;
  location?: string;
  contentType: string;
  body: Buffer;
}> {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === "https:" ? https : http;
    const request = transport.request(
      {
        protocol: url.protocol,
        hostname: pinnedAddress,
        port: url.port || undefined,
        path: `${url.pathname}${url.search}`,
        method: "GET",
        servername: url.protocol === "https:" ? url.hostname : undefined,
        headers: {
          Host: url.host,
          "User-Agent": "VeritasArticleReader/1.0",
          Accept: "text/html,text/plain;q=0.9",
          "Accept-Encoding": "identity",
        },
        timeout: REQUEST_TIMEOUT_MS,
        maxHeaderSize: 16 * 1024,
      },
      (response) => {
        const status = response.statusCode ?? 502;
        const location = response.headers.location;
        const contentType = response.headers["content-type"] ?? "";
        if ([301, 302, 303, 307, 308].includes(status) && location) {
          response.resume();
          resolve({ status, location, contentType, body: Buffer.alloc(0) });
          return;
        }
        if (status < 200 || status >= 300) {
          response.resume();
          reject(
            new ApiError(
              "ARTICLE_FETCH_FAILED",
              "The article could not be fetched.",
              422,
            ),
          );
          return;
        }
        if (!/^(text\/html|text\/plain)(?:;|$)/i.test(contentType)) {
          response.resume();
          reject(
            new ApiError(
              "UNSUPPORTED_CONTENT",
              "The URL did not return an HTML or plain text article.",
              415,
            ),
          );
          return;
        }
        const chunks: Buffer[] = [];
        let length = 0;
        response.on("data", (chunk: Buffer) => {
          length += chunk.length;
          if (length > MAX_BYTES) {
            request.destroy(
              new ApiError(
                "ARTICLE_TOO_LARGE",
                "The article page exceeds the 2 MB extraction limit.",
                413,
              ),
            );
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () =>
          resolve({ status, contentType, body: Buffer.concat(chunks) }),
        );
      },
    );
    request.on("timeout", () =>
      request.destroy(
        new ApiError(
          "FETCH_TIMEOUT",
          "Fetching the article took too long.",
          504,
        ),
      ),
    );
    request.on("error", reject);
    request.end();
  });
}

function stripHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(
      /<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
      " ",
    )
    .replace(/<(br|\/p|\/div|\/article|\/h[1-6]|\/li|\/tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Math.min(Number(code), 0x10ffff)),
    )
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchArticleText(
  value: string,
): Promise<{ text: string; finalUrl: string }> {
  let url = validatePublicUrl(value);
  for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
    url = validatePublicUrl(url.href);
    const address = await resolvePublic(url.hostname.replace(/^\[|\]$/g, ""));
    const result = await requestOnce(url, address);
    if (result.location) {
      if (redirect === MAX_REDIRECTS)
        throw new ApiError(
          "TOO_MANY_REDIRECTS",
          "The article URL redirected too many times.",
          422,
        );
      url = validatePublicUrl(new URL(result.location, url).href);
      continue;
    }
    const charset = /charset=([^;\s]+)/i
      .exec(result.contentType)?.[1]
      ?.replace(/["']/g, "")
      .toLowerCase();
    const encoding = ["utf8", "utf-8", "latin1", "ascii", "utf16le"].includes(
      charset ?? "",
    )
      ? charset === "utf-8"
        ? "utf8"
        : (charset as BufferEncoding)
      : "utf8";
    const raw = result.body.toString(encoding);
    const text = /text\/plain/i.test(result.contentType)
      ? raw.replace(/\s+/g, " ").trim()
      : stripHtml(raw);
    if (text.length < 40)
      throw new ApiError(
        "ARTICLE_TEXT_NOT_FOUND",
        "Readable article text was not found. Paste the text instead.",
        422,
      );
    return { text: text.slice(0, 1_000_000), finalUrl: url.href };
  }
  throw new ApiError(
    "ARTICLE_FETCH_FAILED",
    "The article could not be fetched.",
    422,
  );
}

export async function extractArticleText(
  value: string,
): Promise<{ text: string; finalUrl: string }> {
  const url = validatePublicUrl(value);
  return withDeduplication(`url:${digest(url.href)}`, () =>
    fetchArticleText(url.href),
  );
}
