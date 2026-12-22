import { describe, expect, it } from "vitest";
import { analysisRequestSchema } from "@/lib/validation/analysis";

describe("analysisRequestSchema", () => {
  it("accepts a claim with an optional valid source URL", () => {
    expect(analysisRequestSchema.safeParse({ text: "A sufficiently detailed claim to meet the minimum length.", sourceUrl: "https://example.com/story" }).success).toBe(true);
  });

  it("rejects short claims and unknown fields", () => {
    expect(analysisRequestSchema.safeParse({ text: "too short" }).success).toBe(false);
    expect(analysisRequestSchema.safeParse({ text: "A sufficiently detailed claim to meet the minimum length.", extra: true }).success).toBe(false);
  });
});
