import { afterEach, describe, expect, it, vi } from "vitest";
import { resetApiControlsForTests } from "@/lib/api/controls";

vi.mock("@/lib/api/analysis", async (importActual) => {
  const actual = await importActual<typeof import("@/lib/api/analysis")>();
  return {
    ...actual,
    runAnalysis: vi.fn(
      async (
        _request: Request,
        input: { text: string; sourceUrl?: string },
      ) => ({
        result: { verdict: "Unverifiable" },
        analysis_id: null,
        received_text: input.text,
      }),
    ),
  };
});
vi.mock("@/lib/api/url-extractor", async (importActual) => {
  const actual = await importActual<typeof import("@/lib/api/url-extractor")>();
  return {
    ...actual,
    extractArticleText: vi.fn(async (url: string) => ({
      text: "A sufficiently long extracted article text for a test request.",
      finalUrl: url,
    })),
  };
});
vi.mock("@/lib/api/auth", () => ({
  requireAuth: vi.fn(async () => {
    throw new (await import("@/lib/api/errors")).ApiError(
      "UNAUTHENTICATED",
      "Sign in to access this resource.",
      401,
    );
  }),
  getOptionalAuth: vi.fn(async () => null),
}));

import { POST as analyze } from "@/app/api/analyze/route";
import { POST as verifyUrl } from "@/app/api/verify-url/route";
import { POST as verifyImage } from "@/app/api/verify-image/route";
import { GET as getHistory } from "@/app/api/history/route";
import {
  GET as getHistoryItem,
  DELETE as deleteHistoryItem,
} from "@/app/api/history/[id]/route";
import { GET as getReport } from "@/app/api/report/[id]/route";
import { extractArticleText } from "@/lib/api/url-extractor";

afterEach(() => {
  resetApiControlsForTests();
  vi.clearAllMocks();
});

describe("API routes", () => {
  it("rejects invalid analysis bodies with a stable error structure", async () => {
    const response = await analyze(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "", unexpected: true }),
      }),
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_REQUEST", message: expect.any(String) },
      request_id: expect.any(String),
    });
  });

  it("maps malformed JSON and unsupported media types to stable errors", async () => {
    const malformed = await analyze(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not-json",
      }),
    );
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toMatchObject({
      error: { code: "INVALID_REQUEST" },
    });

    const unsupported = await analyze(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: "news claim",
      }),
    );
    expect(unsupported.status).toBe(415);
    await expect(unsupported.json()).resolves.toMatchObject({
      error: { code: "UNSUPPORTED_MEDIA_TYPE" },
    });
  });

  it("rejects private URL targets before fetching", async () => {
    const response = await verifyUrl(
      new Request("http://localhost/api/verify-url", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: "http://127.0.0.1/admin" }),
      }),
    );
    expect(response.status).toBe(400);
    expect(extractArticleText).not.toHaveBeenCalled();
  });

  it("fetches and analyzes a valid public URL through the URL route", async () => {
    const response = await verifyUrl(
      new Request("http://localhost/api/verify-url", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: "https://news.example/story" }),
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: { result: { verdict: "Unverifiable" }, analysis_id: null },
      request_id: expect.any(String),
    });
    expect(extractArticleText).toHaveBeenCalledOnce();
  });

  it("validates image uploads before calling AI", async () => {
    const response = await verifyImage(
      new Request("http://localhost/api/verify-image", {
        method: "POST",
        body: new FormData(),
      }),
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "IMAGE_REQUIRED" },
    });
  });

  it("rejects an image whose claimed MIME type does not match its bytes", async () => {
    const body = new FormData();
    body.set(
      "image",
      new File([new Uint8Array([0, 1, 2, 3])], "claim.png", {
        type: "image/png",
      }),
    );
    const response = await verifyImage(
      new Request("http://localhost/api/verify-image", {
        method: "POST",
        body,
      }),
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_IMAGE" },
    });
  });

  it("requires a Supabase user for history", async () => {
    const response = await getHistory(
      new Request("http://localhost/api/history"),
    );
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("protects individual history, report, and delete endpoints", async () => {
    const context = {
      params: Promise.resolve({ id: "5c85b694-9ac1-4b3f-800d-b44a1f7f725d" }),
    };
    const requests = await Promise.all([
      getHistoryItem(new Request("http://localhost/api/history/id"), context),
      getReport(new Request("http://localhost/api/report/id"), context),
      deleteHistoryItem(
        new Request("http://localhost/api/history/id", { method: "DELETE" }),
        context,
      ),
    ]);
    expect(requests.map((response) => response.status)).toEqual([
      401, 401, 401,
    ]);
  });
});
