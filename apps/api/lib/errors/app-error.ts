import type { AppErrorCode } from "@gmcan/contracts/error";

/** A failure named by what went wrong. The error middleware picks the HTTP status from the code. */
export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const invalidRequest = (message: string, details?: unknown) => new AppError("invalid_request", message, details);
export const unauthorized = (message = "Unauthorized") => new AppError("unauthorized", message);
export const forbidden = (message = "Forbidden") => new AppError("forbidden", message);
export const notFound = (message = "Not found") => new AppError("not_found", message);
export const conflict = (message: string) => new AppError("conflict", message);

/** The row, or a not_found error when the lookup found none. */
export function found<T>(row: T | undefined | null): T {
  if (row === undefined || row === null) throw notFound();
  return row;
}
