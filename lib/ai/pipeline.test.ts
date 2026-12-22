import { describe, expect, it } from "vitest";
import type {
  GenerateContentParameters,
  GenerateContentResponse,
} from "@google/genai";
import type { GeminiClient } from "@/lib/ai/client";
import {
  analyzeNews,
  clearAnalysisCache,
  findEvidence,
} from "@/lib/ai/pipeline";

function response(
  text: string,
  urls: Array<{ uri: string; title: string }> = [],
): GenerateContentResponse {
  return {
    text,
    candidates: [
      { groundingMetadata: { groundingChunks: urls.map((web) => ({ web })) } },
    ],
  } as GenerateContentResponse;
}

function mockClient(): GeminiClient & { calls: GenerateContentParameters[] } {
  const calls: GenerateContentParameters[] = [];
  return {
    calls,
    models: {
      generateContent: async (params) => {
        calls.push(params);
        const prompt = String(params.contents);
        if (prompt.includes("Extract at most"))
          return response(
            '{"claims":[{"claim":"The council passed the bill.","quote":"The council passed the bill."}]}',
          );
        if (prompt.startsWith("Research this factual claim"))
          return response(
            '{"stance":"supports","summary":"A report confirms the vote."}',
            [
              { uri: "https://news.example/story", title: "News report" },
              { uri: "javascript:alert(1)", title: "invalid" },
            ],
          );
        if (prompt.startsWith("Assess the publisher"))
          return response(
            '{"sufficient_information":true,"reputation":"Established","transparency":"Named staff","sensationalism":"Low","summary":"Some public record."}',
          );
        if (prompt.startsWith("Detect clear instances"))
          return response(
            '{"flags":[{"type":"emotional_manipulation","snippet":"The council passed the bill.","explanation":"Strong wording."},{"type":"clickbait","snippet":"invented quote","explanation":"This must be discarded."}]}',
          );
        if (prompt.startsWith("Produce a balanced assessment"))
          return response(
            '{"verdict":"Likely Credible","credibility_score":82,"confidence":"medium","summary":"The claim has support.","limitations":["One claim was checked."]}',
          );
        throw new Error("unexpected prompt");
      },
    },
  };
}

describe("Gemini analysis pipeline", () => {
  it("keeps only grounding metadata URLs and exact quoted snippets, then caches identical input", async () => {
    clearAnalysisCache();
    const client = mockClient();
    const result = await analyzeNews(
      {
        text: "The council passed the bill.",
        sourceUrl: "https://publisher.example/article",
      },
      { client, model: "test-model" },
    );
    expect(result.sources).toEqual([
      { url: "https://news.example/story", title: "News report" },
    ]);
    expect(result.manipulation_flags).toHaveLength(1);
    expect(result.claims[0]?.stance).toBe("supports");
    expect(client.calls[1]?.config?.tools).toEqual([{ googleSearch: {} }]);
    expect(client.calls.every((call) => call.config?.systemInstruction)).toBe(
      true,
    );
    const repeat = await analyzeNews(
      {
        text: "The council   passed the bill.",
        sourceUrl: "https://publisher.example/article",
      },
      { client, model: "test-model" },
    );
    expect(repeat).toEqual(result);
    expect(client.calls).toHaveLength(5);
  });

  it("retries transient errors and returns a clean quota error after repeated 429s", async () => {
    let calls = 0;
    const client: GeminiClient = {
      models: {
        generateContent: async () => {
          calls += 1;
          const error = Object.assign(new Error("private provider details"), {
            status: 429,
          });
          throw error;
        },
      },
    };
    await expect(
      findEvidence({ claim: "A fact", quote: "A fact" }, client, "test-model", {
        retries: 1,
      }),
    ).rejects.toMatchObject({
      code: "AI_QUOTA_EXHAUSTED",
      message:
        "The AI service quota is currently unavailable. Please try again later.",
    });
    expect(calls).toBe(2);
  });
});
