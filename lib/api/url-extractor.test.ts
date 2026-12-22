import { describe, expect, it } from "vitest";
import { validatePublicUrl } from "@/lib/api/url-extractor";

describe("public article URL validation", () => {
  it.each([
    "http://127.0.0.1/admin",
    "http://[::1]/admin",
    "http://metadata.google.internal/computeMetadata/v1",
    "file:///etc/passwd",
    "https://user:secret@news.example/story",
    "https://news.example:8443/story",
    "http://news.example:8080/story",
  ])("rejects restricted URL %s", (value) => {
    expect(() => validatePublicUrl(value)).toThrow();
  });

  it("accepts public HTTP(S) URLs and removes fragments", () => {
    expect(validatePublicUrl("https://news.example/story#share").href).toBe(
      "https://news.example/story",
    );
  });
});
