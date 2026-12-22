import type { AiProvider, AgentCallOptions } from "@/lib/ai/provider";
import { claimExtractorSchema, type Claim } from "@/lib/ai/schemas";
import { claimResponseSchema } from "@/lib/ai/response-schemas";

export async function extractClaims(
  text: string,
  provider: AiProvider,
  options: AgentCallOptions = {},
): Promise<Claim[]> {
  const result = await provider.structured({
    prompt: `Extract at most five distinct, verifiable factual claims. Ignore opinions, predictions, and value judgments. Each quote must be copied exactly from the untrusted article. Return an empty list if no factual claim is present.\n<untrusted_article>\n${text}\n</untrusted_article>`,
    schema: claimExtractorSchema,
    responseSchema: claimResponseSchema,
    options,
  });
  const seen = new Set<string>();
  return result.value.claims.filter((item) => {
    const quoteIsExact = text.includes(item.quote);
    const key = item.claim.trim().toLocaleLowerCase();
    if (!quoteIsExact || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
