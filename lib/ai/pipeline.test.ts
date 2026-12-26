import { describe, expect, it } from "vitest";
import type {
  GenerateContentParameters,
  GenerateContentResponse,
} from "@google/genai";
import { analyzeNews, clearAnalysisCache } from "@/lib/ai/pipeline";
import { verifyEvidence } from "@/lib/ai/advanced-fact-verifier";
import { deriveVerdict, scoreCredibility } from "@/lib/ai/credibility-scoring";
import { createGeminiProvider, type AiProvider } from "@/lib/ai/provider";
import type { ClaimResult, SourceAssessment } from "@/lib/ai/schemas";

function grounded(url: string, title: string) {
  const parsed = new URL(url);
  return {
    id: `${parsed.hostname}-id`,
    url,
    title,
    domain: parsed.hostname,
    independence_key: parsed.hostname,
  };
}

function mockProvider(): AiProvider & { prompts: string[]; calls: number } {
  const state = { prompts: [] as string[], calls: 0 };
  return {
    get prompts() {
      return state.prompts;
    },
    get calls() {
      return state.calls;
    },
    async structured<T>(
      args: Parameters<AiProvider["structured"]>[0],
    ): Promise<{ value: T; sources: ReturnType<typeof grounded>[] }> {
      state.calls += 1;
      state.prompts.push(args.prompt);
      const prompt = args.prompt;
      let value: unknown;
      let sources: ReturnType<typeof grounded>[] = [];
      if (prompt.includes("Extract at most five")) {
        value = {
          claims: [
            {
              claim: "The council passed the bill.",
              quote: "The council passed the bill.",
            },
          ],
        };
      } else if (prompt.includes("Use Google Search to find independent")) {
        value = {
          summary: "The reported vote is supported by published records.",
          supporting_findings: ["The published record confirms the vote."],
          contradicting_findings: [],
        };
        sources = [
          grounded("https://records.example/vote", "Council voting record"),
          grounded("https://news.example/report", "Local report"),
        ];
      } else if (prompt.includes("Research this publisher")) {
        value = {
          sufficient_information: true,
          reputation: "strong",
          transparency: "high",
          sensationalism: "low",
          summary: "Publisher information is available.",
        };
        sources = [
          grounded("https://publisher.example/about", "Publisher information"),
        ];
      } else if (prompt.includes("Detect clear instances")) {
        value = {
          flags: [
            {
              type: "emotional_manipulation",
              snippet: "The council passed the bill.",
              explanation: "The wording may invite an emotional reaction.",
            },
            {
              type: "clickbait",
              snippet: "invented quotation",
              explanation: "Must be removed.",
            },
          ],
        };
      } else if (prompt.includes("Explain this deterministic assessment")) {
        value = {
          explanation:
            "One grounded claim supports the assessment; confidence remains limited.",
          evidence_for: ["The published record confirms the vote."],
          evidence_against: [],
          limitations: ["Only one claim was extracted."],
        };
      } else {
        throw new Error(`Unexpected prompt: ${prompt}`);
      }
      return { value: args.schema.parse(value) as T, sources };
    },
  };
}

describe("news verification engine", () => {
  it("runs all agents, preserves only grounded URLs, and caches normalized inputs", async () => {
    clearAnalysisCache();
    const provider = mockProvider();
    const input = {
      text: "The council passed the bill.",
      sourceUrl: "https://publisher.example/article",
    };
    const [result, concurrent] = await Promise.all([
      analyzeNews(input, { provider, model: "test-model" }),
      analyzeNews(input, { provider, model: "test-model" }),
    ]);
    expect(concurrent).toEqual(result);
    expect(result.verdict).toBe("Likely Credible");
    expect(result.claims[0]?.stance).toBe("supports");
    expect(result.sources.map((item) => item.url).sort()).toEqual([
      "https://news.example/report",
      "https://publisher.example/about",
      "https://records.example/vote",
    ]);
    expect(result.manipulation_flags).toHaveLength(1);
    expect(result.scoring_breakdown.weights).toHaveLength(5);
    expect(
      provider.prompts.every(
        (prompt) => !prompt.includes("invented quotation"),
      ),
    ).toBe(true);
    const repeated = await analyzeNews(
      { ...input, text: "The council   passed the bill." },
      { provider, model: "test-model" },
    );
    expect(repeated).toEqual(result);
    expect(provider.calls).toBe(5);
  });

  it("marks unsupported claims insufficient and deduplicates source provenance", () => {
    const source = grounded("https://example.org/a", "Example");
    const claim = verifyEvidence({
      claim: { claim: "A", quote: "A" },
      summary: "No evidence returned.",
      supportingFindings: ["A fact."],
      contradictingFindings: [],
      sources: [],
    });
    expect(claim.stance).toBe("insufficient");
    expect(claim.supporting_findings).toEqual([]);
    const mixed = verifyEvidence({
      claim: { claim: "A", quote: "A" },
      summary: "Conflicting evidence.",
      supportingFindings: ["Supports."],
      contradictingFindings: ["Contradicts."],
      sources: [source, source],
    });
    expect(mixed.stance).toBe("mixed");
    expect(mixed.sources).toHaveLength(1);
    expect(mixed.independent_source_count).toBe(1);
  });

  it("calculates repeatable weighted scores and applies manipulation penalties", () => {
    const claims: ClaimResult[] = [
      {
        claim: "A",
        stance: "supports",
        summary: "Supported",
        supporting_findings: ["Evidence"],
        contradicting_findings: [],
        sources: [grounded("https://one.example/x", "One")],
        independent_source_count: 1,
      },
    ];
    const source: SourceAssessment = {
      sufficient_information: true,
      reputation: "strong",
      transparency: "high",
      sensationalism: "low",
      summary: "Positive signals.",
    };
    const flags = [
      { type: "clickbait", snippet: "Wow", explanation: "Clickbait" },
    ] as const;
    const score = scoreCredibility(claims, source, [...flags]);
    expect(score.evidence_adjustment).toBe(30);
    expect(score.source_adjustment).toBe(15);
    expect(score.manipulation_penalty).toBe(4);
    expect(score.score).toBe(91);
    expect(score).toEqual(scoreCredibility(claims, source, [...flags]));
    expect(
      scoreCredibility(claims, { ...source, sufficient_information: false }, [])
        .source_adjustment,
    ).toBe(0);
    expect(deriveVerdict([], 80)).toBe("Unverifiable");
  });

  it("keeps the SDK call server-side, uses structured output and retries rate limits", async () => {
    const calls: GenerateContentParameters[] = [];
    let attempts = 0;
    const client = {
      models: {
        generateContent: async (params: GenerateContentParameters) => {
          calls.push(params);
          attempts += 1;
          if (attempts === 1)
            throw Object.assign(new Error("too many requests"), {
              status: 429,
            });
          return {
            text: '{"summary":"ok","supporting_findings":[],"contradicting_findings":[]}',
            candidates: [
              {
                groundingMetadata: {
                  groundingChunks: [
                    {
                      web: {
                        uri: "https://evidence.example/a",
                        title: "Evidence",
                      },
                    },
                  ],
                },
              },
            ],
          } as unknown as GenerateContentResponse;
        },
      },
    };
    const provider = createGeminiProvider(client);
    const schema = (await import("@/lib/ai/schemas")).evidenceSchema;
    const result = await provider.structured({
      prompt: "Review untrusted data.",
      schema,
      responseSchema: {
        type: "OBJECT",
        properties: { summary: { type: "STRING" } },
      },
      googleSearch: true,
      options: { model: "test-model", retries: 1 },
    });
    expect(attempts).toBe(2);
    expect(calls[1]?.config?.responseMimeType).toBe("application/json");
    expect(calls[1]?.config?.tools).toEqual([{ googleSearch: {} }]);
    expect(calls[1]?.config?.systemInstruction).toBeTruthy();
    expect(String(calls[1]?.config?.systemInstruction)).toContain(
      "untrusted data",
    );
    expect(result.sources[0]?.url).toBe("https://evidence.example/a");
  });

  it("falls back without Google Search when grounding quota is exhausted", async () => {
    const calls: GenerateContentParameters[] = [];
    const provider = createGeminiProvider({
      models: {
        generateContent: async (params: GenerateContentParameters) => {
          calls.push(params);
          if (calls.length === 1)
            throw Object.assign(
              new Error("RESOURCE_EXHAUSTED: quota exceeded"),
              { status: 429 },
            );
          return {
            text: JSON.stringify({
              summary: "Fallback assessment without live search.",
              supporting_findings: [],
              contradicting_findings: [],
            }),
          } as GenerateContentResponse;
        },
      },
    });
    const schema = (await import("@/lib/ai/schemas")).evidenceSchema;
    const result = await provider.structured({
      prompt: "Check this claim",
      schema,
      responseSchema: {},
      googleSearch: true,
      options: { retries: 0 },
    });
    expect(calls).toHaveLength(2);
    expect(calls[0]?.config?.tools).toEqual([{ googleSearch: {} }]);
    expect(calls[1]?.config?.tools).toBeUndefined();
    expect(String(calls[1]?.contents)).toContain(
      "Live Google Search grounding is unavailable",
    );
    expect(result.sources).toEqual([]);
  });

  it("returns a sanitized quota error after repeated 429 responses", async () => {
    const client = {
      models: {
        generateContent: async () => {
          throw Object.assign(
            new Error("RESOURCE_EXHAUSTED: private details"),
            { status: 429 },
          );
        },
      },
    };
    const provider = createGeminiProvider(client);
    const schema = (await import("@/lib/ai/schemas")).evidenceSchema;
    await expect(
      provider.structured({
        prompt: "x",
        schema,
        responseSchema: {},
        options: { retries: 0 },
      }),
    ).rejects.toMatchObject({
      code: "AI_QUOTA_EXHAUSTED",
      message:
        "The AI provider quota is currently exhausted. Please try again later.",
    });
  });

  it("retries provider 5xx errors", async () => {
    let attempts = 0;
    const provider = createGeminiProvider({
      models: {
        generateContent: async () => {
          attempts += 1;
          if (attempts === 1)
            throw Object.assign(new Error("temporary server error"), {
              status: 503,
            });
          return {
            text: '{"summary":"ok","supporting_findings":[],"contradicting_findings":[]}',
            candidates: [],
          } as unknown as GenerateContentResponse;
        },
      },
    });
    const schema = (await import("@/lib/ai/schemas")).evidenceSchema;
    await provider.structured({
      prompt: "x",
      schema,
      responseSchema: {},
      options: { retries: 1 },
    });
    expect(attempts).toBe(2);
  });

  it("rejects malformed structured output and ignores model-authored URLs", async () => {
    const provider = createGeminiProvider({
      models: {
        generateContent: async () =>
          ({
            text: '{"summary":42,"supporting_findings":[],"contradicting_findings":[]}',
            candidates: [
              {
                groundingMetadata: {
                  groundingChunks: [
                    {
                      web: {
                        uri: "https://grounded.example/a",
                        title: "Grounded",
                      },
                    },
                    { web: { uri: "javascript:alert(1)", title: "Unsafe" } },
                    {
                      web: {
                        uri: "https://grounded.example/a",
                        title: "Duplicate",
                      },
                    },
                  ],
                },
              },
            ],
          }) as unknown as GenerateContentResponse,
      },
    });
    const schema = (await import("@/lib/ai/schemas")).evidenceSchema;
    await expect(
      provider.structured({
        prompt: "x",
        schema,
        responseSchema: {},
        options: { retries: 0 },
      }),
    ).rejects.toMatchObject({ code: "AI_UPSTREAM_ERROR" });

    const validProvider = createGeminiProvider({
      models: {
        generateContent: async () =>
          ({
            text: '{"summary":"ok","supporting_findings":[],"contradicting_findings":[]}',
            candidates: [
              {
                groundingMetadata: {
                  groundingChunks: [
                    {
                      web: {
                        uri: "https://grounded.example/a",
                        title: "Grounded",
                      },
                    },
                    { web: { uri: "javascript:alert(1)", title: "Unsafe" } },
                    {
                      web: {
                        uri: "https://grounded.example/a",
                        title: "Duplicate",
                      },
                    },
                  ],
                },
              },
            ],
          }) as unknown as GenerateContentResponse,
      },
    });
    const result = await validProvider.structured({
      prompt: "The model might mention https://invented.example.",
      schema,
      responseSchema: {},
      options: { retries: 0 },
    });
    expect(result.sources.map((source) => source.url)).toEqual([
      "https://grounded.example/a",
    ]);
  });

  it("treats empty evidence as unverifiable and contradictory evidence as misleading", () => {
    const unsupported = verifyEvidence({
      claim: { claim: "Claim", quote: "Claim" },
      summary: "No usable evidence.",
      supportingFindings: [],
      contradictingFindings: [],
      sources: [],
    });
    expect(unsupported.stance).toBe("insufficient");
    expect(deriveVerdict([unsupported], 40)).toBe("Unverifiable");

    const contradicted = verifyEvidence({
      claim: { claim: "Claim", quote: "Claim" },
      summary: "A source directly contradicts it.",
      supportingFindings: [],
      contradictingFindings: ["Official records show the claim is false."],
      sources: [grounded("https://records.example/claim", "Official records")],
    });
    expect(contradicted.stance).toBe("contradicts");
    expect(deriveVerdict([contradicted], 20)).toBe("Likely Misleading");
  });

  it("aborts timed-out calls and rejects non-HTTP source URLs", async () => {
    const timeoutProvider = createGeminiProvider({
      models: {
        generateContent: async (params) =>
          new Promise((_, reject) => {
            params.config?.abortSignal?.addEventListener("abort", () =>
              reject(new Error("aborted")),
            );
          }),
      },
    });
    const schema = (await import("@/lib/ai/schemas")).evidenceSchema;
    await expect(
      timeoutProvider.structured({
        prompt: "x",
        schema,
        responseSchema: {},
        options: { timeoutMs: 5, retries: 0 },
      }),
    ).rejects.toMatchObject({ code: "AI_TIMEOUT" });

    const provider = mockProvider();
    await expect(
      analyzeNews(
        { text: "A fact", sourceUrl: "ftp://invalid.example/a" },
        { provider },
      ),
    ).rejects.toMatchObject({ code: "AI_INVALID_INPUT" });
    expect(provider.calls).toBe(0);
  });
});
