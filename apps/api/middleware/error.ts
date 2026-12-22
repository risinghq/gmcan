import { randomUUID } from "node:crypto";

import { type AppErrorCode, type ErrorEnvelope, type ErrorHttpStatus, isErrorHttpStatus } from "@gmcan/contracts/error";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import { AppError } from "../lib/errors/app-error.js";

const STATUS_OF: Record<AppErrorCode, ErrorHttpStatus> = {
  invalid_request: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  in_use: 409,
  conflict: 409,
  invariant_violation: 422,
  rate_limited: 429,
  internal_error: 500,
  upstream_failure: 502,
  unavailable: 503,
};

/** The code of a bare HTTP status. The last code listed for a status wins, so 409 reads as `conflict`. */
const CODE_OF = Object.fromEntries(Object.entries(STATUS_OF).map(([code, status]) => [status, code])) as Record<
  ErrorHttpStatus,
  AppErrorCode
>;

/** Build the API error envelope. Callers should throw `AppError` instead. */
function jsonError(
  c: Context,
  status: ErrorHttpStatus,
  code: AppErrorCode,
  message: string,
  details?: unknown,
  traceId: string = randomUUID(),
) {
  const body: ErrorEnvelope = { ok: false, error: { code, status, message, details, traceId } };
  return c.json(body, status);
}

/** Answers 500 and logs the error under the answer's traceId, so a reported id finds its log entry. */
function unexpectedError(c: Context, message: string, err: unknown) {
  const traceId = randomUUID();
  const { message: cause, stack } = err instanceof Error ? err : new Error(String(err));
  console.error({ message, traceId, method: c.req.method, path: c.req.path, cause, stack });
  return jsonError(c, 500, "internal_error", "Internal server error", undefined, traceId);
}

/** Return the status only when the error contract declares it. */
function declaredStatus(status: number): ErrorHttpStatus | undefined {
  return isErrorHttpStatus(status) ? status : undefined;
}

/**
 * D1 and bun:sqlite both surface SQLite's own message text, so a restricted delete or a duplicate
 * key is recognisable without a driver-specific error class.
 */
function isConstraintViolation(err: unknown): boolean {
  return err instanceof Error && /(FOREIGN KEY|UNIQUE) constraint failed/.test(err.message);
}

export function onError(err: unknown, c: Context) {
  if (err instanceof AppError) {
    return jsonError(c, STATUS_OF[err.code], err.code, err.message, err.details);
  }

  if (err instanceof HTTPException) {
    const status = declaredStatus(err.status);
    if (status) return jsonError(c, status, CODE_OF[status], err.message);
    // An undeclared status cannot be represented accurately in the error contract.
    // Add the status to the contract before throwing it.
    return unexpectedError(c, `HTTPException with undeclared status ${err.status}`, err);
  }

  if (isConstraintViolation(err)) {
    // Only a delete can fail because other records hold a reference to its record.
    if (c.req.method === "DELETE") return jsonError(c, 409, "in_use", "Other records use this one");
    return jsonError(c, 409, "conflict", "The change conflicts with related records");
  }

  return unexpectedError(c, "Unhandled error in API route", err);
}

export function onNotFound(c: Context) {
  return jsonError(c, 404, "not_found", "Not found");
}
