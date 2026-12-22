import { z } from "zod";

export const analysisRequestSchema = z.object({
  text: z.string().trim().min(40, "Add at least 40 characters to analyze.").max(12000, "Keep the text under 12,000 characters."),
  sourceUrl: z.string().trim().url("Enter a valid URL.").optional().or(z.literal("")),
}).strict();

export type AnalysisRequest = z.infer<typeof analysisRequestSchema>;
