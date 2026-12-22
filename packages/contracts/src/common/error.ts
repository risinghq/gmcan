export const APP_ERROR_CODES = [
  "invalid_request",
  "unauthorized",
  "forbidden",
  "not_found",
  "conflict",
  "in_use",
  "rate_limited",
  "upstream_failure",
  "unavailable",
  "invariant_violation",
  "internal_error",
] as const;

export const ERROR_HTTP_STATUSES = [400, 401, 403, 404, 409, 422, 429, 500, 502, 503] as const;

export type AppErrorCode = (typeof APP_ERROR_CODES)[number];
export type ErrorHttpStatus = (typeof ERROR_HTTP_STATUSES)[number];

export interface ErrorEnvelope {
  ok: false;
  error: {
    code: AppErrorCode;
    status: ErrorHttpStatus;
    message: string;
    details?: unknown;
    traceId?: string;
  };
}

/**
 * The error of a body that is an error envelope, or undefined. A plain check rather than a schema,
 * so the web reads errors without loading zod in its initial bundle.
 */
export function errorOf(body: unknown): ErrorEnvelope["error"] | undefined {
  if (!isRecord(body)) return undefined;
  const { ok, error } = body;
  if (ok !== false || !isRecord(error)) return undefined;
  const { code, status, message, traceId } = error;
  if (!APP_ERROR_CODES.includes(code as AppErrorCode)) return undefined;
  if (!isErrorHttpStatus(status)) return undefined;
  if (typeof message !== "string") return undefined;
  if (traceId !== undefined && typeof traceId !== "string") return undefined;
  return error as ErrorEnvelope["error"];
}

export function isErrorHttpStatus(status: unknown): status is ErrorHttpStatus {
  return ERROR_HTTP_STATUSES.includes(status as ErrorHttpStatus);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
