import { describe, expect, it } from "vitest";
import { parseArticleHtml } from "@/lib/ingest/article";

describe("article ingestion parsing", () => {
  it("extracts the readable title, main content, domain, and publication date", () => {
    const article = parseArticleHtml(
      `<!doctype html><html><head>
        <title>Example article</title>
        <meta property="article:published_time" content="2026-12-01T12:00:00Z">
      </head><body>
        <nav>Home About Contact</nav>
        <article><h1>City council approves new housing plan</h1>
          <p>The city council approved a new housing plan during its public meeting on Tuesday.</p>
          <p>The proposal will add homes near transit and publish quarterly construction updates.</p>
        </article>
        <footer>Subscribe to our newsletter</footer>
      </body></html>`,
      "https://news.example/story",
    );

    expect(article.title).toBe("Example article");
    expect(article.text).toContain(
      "The city council approved a new housing plan",
    );
    expect(article.text).not.toContain("Home About Contact");
    expect(article.domain).toBe("news.example");
    expect(article.publishedAt).toBe("2026-12-01T12:00:00.000Z");
  });

  it("returns a clear paywall error when access text replaces the article", () => {
    expect(() =>
      parseArticleHtml(
        "<html><head><title>Subscriber story</title></head><body><main>Subscribe to continue reading this subscriber-only article.</main></body></html>",
        "https://news.example/premium",
      ),
    ).toThrow(/paywalled or access-restricted/);
  });

  it("reads publish dates from JSON-LD metadata", () => {
    const article = parseArticleHtml(
      `<html><head><title>Long form report</title>
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"NewsArticle","datePublished":"2026-11-20T08:30:00Z"}</script>
      </head><body><article><h1>Long form report</h1>
        <p>This is a sufficiently long paragraph with details about the report, the people involved, and the events described.</p>
        <p>A second paragraph provides context and the publication's account of the event.</p>
      </article></body></html>`,
      "https://news.example/report",
    );
    expect(article.publishedAt).toBe("2026-11-20T08:30:00.000Z");
  });

  it("returns an empty-content error for pages without an article", () => {
    expect(() =>
      parseArticleHtml(
        "<html><body><nav>Home Latest Topics</nav><footer>About us</footer></body></html>",
        "https://news.example/empty",
      ),
    ).toThrow(/No readable article content/);
  });
});
