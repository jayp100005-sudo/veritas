export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly headers: HeadersInit = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function publicError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof AiPipelineError) {
    const status =
      error.code === "AI_INVALID_INPUT"
        ? 400
        : error.code === "AI_RATE_LIMITED" ||
            error.code === "AI_QUOTA_EXHAUSTED"
          ? 429
          : error.code === "AI_TIMEOUT"
            ? 504
            : error.code === "AI_NOT_CONFIGURED"
              ? 503
              : 502;
    return new ApiError(error.code, error.message, status);
  }
  return new ApiError(
    "INTERNAL_ERROR",
    "The request could not be completed.",
    500,
  );
}
import { AiPipelineError } from "@/lib/ai/errors";
