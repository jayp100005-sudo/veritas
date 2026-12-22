import type { EvidenceReport } from "@/lib/ai/evidence-agent";
import {
  claimResultSchema,
  type ClaimResult,
  type Source,
} from "@/lib/ai/schemas";

function uniqueSources(sources: Source[]): Source[] {
  return [...new Map(sources.map((source) => [source.url, source])).values()];
}

/** Resolves both directions explicitly; no grounded source means no factual verdict. */
export function verifyEvidence(report: EvidenceReport): ClaimResult {
  const sources = uniqueSources(report.sources);
  const hasSupport = report.supportingFindings.length > 0;
  const hasContradiction = report.contradictingFindings.length > 0;
  const grounded = sources.length > 0;
  const stance =
    !grounded || (!hasSupport && !hasContradiction)
      ? "insufficient"
      : hasSupport && hasContradiction
        ? "mixed"
        : hasSupport
          ? "supports"
          : "contradicts";
  return claimResultSchema.parse({
    claim: report.claim.claim,
    stance,
    summary: grounded
      ? report.summary
      : "Search did not return grounded source metadata; evidence is insufficient.",
    supporting_findings: grounded ? report.supportingFindings : [],
    contradicting_findings: grounded ? report.contradictingFindings : [],
    sources,
    independent_source_count: new Set(
      sources.map((source) => source.independence_key),
    ).size,
  });
}
