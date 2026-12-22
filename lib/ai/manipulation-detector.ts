import type { AiProvider, AgentCallOptions } from "@/lib/ai/provider";
import { manipulationSchema, type ManipulationFlag } from "@/lib/ai/schemas";
import { manipulationResponseSchema } from "@/lib/ai/response-schemas";

export async function detectManipulation(
  text: string,
  provider: AiProvider,
  options: AgentCallOptions = {},
): Promise<ManipulationFlag[]> {
  const result = await provider.structured({
    prompt: `Detect clear instances of clickbait, emotional manipulation, missing attribution, logical fallacies, or one-sidedness. Return only detected flags. Every snippet must be an exact substring of the untrusted article. Do not invent or paraphrase snippets.\n<untrusted_article>\n${text}\n</untrusted_article>`,
    schema: manipulationSchema,
    responseSchema: manipulationResponseSchema,
    options,
  });
  const seen = new Set<string>();
  return result.value.flags.filter((flag) => {
    const key = `${flag.type}:${flag.snippet.toLocaleLowerCase()}`;
    if (!text.includes(flag.snippet) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
