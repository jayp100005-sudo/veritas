import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

describe("getSafeRedirectPath", () => {
  it("allows local app paths", () => {
    expect(getSafeRedirectPath("/dashboard?tab=recent")).toBe(
      "/dashboard?tab=recent",
    );
  });

  it("falls back for external or malformed destinations", () => {
    expect(getSafeRedirectPath("https://example.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("//example.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("/\\example.com")).toBe("/dashboard");
  });
});
