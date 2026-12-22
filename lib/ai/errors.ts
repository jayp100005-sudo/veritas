export type AiErrorCode =
  | "AI_NOT_CONFIGURED"
  | "AI_QUOTA_EXHAUSTED"
  | "AI_TIMEOUT"
  | "AI_UPSTREAM_ERROR";

export class AiPipelineError extends Error {
  constructor(
    readonly code: AiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AiPipelineError";
  }
}

export function getHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const candidate = error as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
  };
  const status = Number(
    candidate.status ?? candidate.statusCode ?? candidate.code,
  );
  return Number.isFinite(status) ? status : undefined;
}
