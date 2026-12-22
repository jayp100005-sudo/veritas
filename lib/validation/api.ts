import { z } from "zod";
import { ApiError } from "@/lib/api/errors";

export const analyzeRequestSchema = z
  .object({
    text: z.string().max(1_000_000).optional(),
    sourceUrl: z.string().max(2_048).url().optional(),
  })
  .strict();

export const urlRequestSchema = z
  .object({ url: z.string().min(1).max(2_048).url() })
  .strict();
export const historyIdSchema = z.string().uuid();

export function parseJson<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw new ApiError("INVALID_REQUEST", "The request body is invalid.", 400);
  return parsed.data;
}
