import { describe, expect, it } from "vitest";
import {
  assertPublicDnsResults,
  isPrivateAddress,
  validatePublicUrl,
} from "@/lib/api/url-extractor";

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

  it.each([
    "0.0.0.0",
    "10.1.2.3",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "172.31.255.1",
    "192.168.1.1",
    "198.18.0.1",
    "203.0.113.10",
    "224.0.0.1",
    "::",
    "::1",
    "::ffff:192.168.1.2",
    "::ffff:c0a8:0102",
    "fc00::1",
    "fe80::1",
    "ff02::1",
    "2001:db8::1",
    "2002:7f00:1::",
    "64:ff9b::a00:1",
  ])("blocks private or special-use address %s", (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each(["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"])(
    "allows public address %s",
    (address) => {
      expect(isPrivateAddress(address)).toBe(false);
    },
  );

  it("rejects DNS answers if any address is private", () => {
    expect(() =>
      assertPublicDnsResults([
        { address: "93.184.216.34" },
        { address: "127.0.0.1" },
      ]),
    ).toThrow(/restricted network address/);
    expect(() => assertPublicDnsResults([])).toThrow();
  });
});
