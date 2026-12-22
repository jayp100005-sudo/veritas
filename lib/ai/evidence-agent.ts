import type { AiProvider, AgentCallOptions } from "@/lib/ai/provider";
import { evidenceSchema, type Claim, type Source } from "@/lib/ai/schemas";
import { evidenceResponseSchema } from "@/lib/ai/response-schemas";

export type EvidenceReport = {
  claim: Claim;
  summary: string;
  supportingFindings: string[];
  contradictingFindings: string[];
  sources: Source[];
};

function dedupeFindings(findings: string[]): string[] {
  const seen = new Set<string>();
  return findings
    .map((value) => value.trim())
    .filter((value) => {
      const key = value.toLocaleLowerCase().replace(/\s+/g, " ");
      if (!value || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export async function investigateClaim(
  claim: Claim,
  provider: AiProvider,
  options: AgentCallOptions = {},
): Promise<EvidenceReport> {
  const result = await provider.structured({
    prompt: `Use Google Search to find independent, relevant evidence about this claim. List concise evidence supporting and contradicting it separately. Do not treat lack of search results as proof that the claim is false. Do not include URLs or source titles in JSON; sources come only from grounding metadata.\nClaim: ${claim.claim}\nOriginal article quote: ${claim.quote}`,
    schema: evidenceSchema,
    responseSchema: evidenceResponseSchema,
    googleSearch: true,
    options,
  });
  return {
    claim,
    summary: result.value.summary,
    supportingFindings: dedupeFindings(result.value.supporting_findings),
    contradictingFindings: dedupeFindings(result.value.contradicting_findings),
    sources: result.sources,
  };
}
