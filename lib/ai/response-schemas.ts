import type { GenerateContentParameters } from "@google/genai";

type ResponseSchema = NonNullable<
  GenerateContentParameters["config"]
>["responseSchema"];
const obj = (
  properties: Record<string, ResponseSchema>,
  required: string[],
): ResponseSchema => ({ type: "OBJECT", properties, required });
const list = (items: ResponseSchema, maxItems?: number): ResponseSchema => ({
  type: "ARRAY",
  items,
  ...(maxItems ? { maxItems } : {}),
});
const str: ResponseSchema = { type: "STRING" };
const enumStr = (values: string[]): ResponseSchema => ({
  type: "STRING",
  enum: values,
});

export const claimResponseSchema = obj(
  { claims: list(obj({ claim: str, quote: str }, ["claim", "quote"]), 5) },
  ["claims"],
);
export const evidenceResponseSchema = obj(
  {
    summary: str,
    supporting_findings: list(str, 8),
    contradicting_findings: list(str, 8),
  },
  ["summary", "supporting_findings", "contradicting_findings"],
);
export const sourceResponseSchema = obj(
  {
    sufficient_information: { type: "BOOLEAN" },
    reputation: enumStr(["strong", "mixed", "weak", "unknown"]),
    transparency: enumStr(["high", "mixed", "low", "unknown"]),
    sensationalism: enumStr(["low", "moderate", "high", "unknown"]),
    summary: str,
  },
  [
    "sufficient_information",
    "reputation",
    "transparency",
    "sensationalism",
    "summary",
  ],
);
export const manipulationResponseSchema = obj(
  {
    flags: list(
      obj(
        {
          type: enumStr([
            "clickbait",
            "emotional_manipulation",
            "missing_attribution",
            "logical_fallacy",
            "one_sidedness",
          ]),
          snippet: str,
          explanation: str,
        },
        ["type", "snippet", "explanation"],
      ),
      5,
    ),
  },
  ["flags"],
);
export const explainabilityResponseSchema = obj(
  {
    explanation: str,
    evidence_for: list(str, 8),
    evidence_against: list(str, 8),
    limitations: list(str, 8),
  },
  ["explanation", "evidence_for", "evidence_against", "limitations"],
);
