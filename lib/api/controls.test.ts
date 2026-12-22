import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import {
  enforceRateLimit,
  resetApiControlsForTests,
  withDeduplication,
} from "@/lib/api/controls";

describe("API controls", () => {
  it("limits requests with a retry-after header", () => {
    resetApiControlsForTests();
    const request = new Request("http://localhost", {
      headers: { "x-real-ip": "203.0.113.5" },
    });
    enforceRateLimit(request, "test", 1);
    try {
      enforceRateLimit(request, "test", 1);
      expect.fail("expected rate limit");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ code: "RATE_LIMITED", status: 429 });
      expect((error as ApiError).headers).toMatchObject({
        "retry-after": expect.any(String),
      });
    }
  });

  it("reuses a completed identical request result during the idempotency window", async () => {
    resetApiControlsForTests();
    let calls = 0;
    const operation = async () => {
      calls += 1;
      return { value: "one result" };
    };
    const first = await withDeduplication("same-request", operation);
    const second = await withDeduplication("same-request", operation);
    expect(first).toEqual(second);
    expect(calls).toBe(1);
  });

  it("coalesces concurrent identical requests into one operation", async () => {
    resetApiControlsForTests();
    let calls = 0;
    let finish: ((value: string) => void) | undefined;
    const operation = () => {
      calls += 1;
      return new Promise<string>((resolve) => {
        finish = resolve;
      });
    };
    const first = withDeduplication("in-flight", operation);
    const second = withDeduplication("in-flight", operation);
    finish?.("shared");
    await expect(Promise.all([first, second])).resolves.toEqual([
      "shared",
      "shared",
    ]);
    expect(calls).toBe(1);
  });
});
