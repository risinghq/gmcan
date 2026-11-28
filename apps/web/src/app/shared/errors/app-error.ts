import { HttpErrorResponse } from "@angular/common/http";
import { type AppErrorCode, errorOf } from "@gmcan/contracts/error";

export type NavigationAppError = {
  code: AppErrorCode;
  message: string;
  details?: unknown;
  cause?: unknown;
};

export class RouteDataError extends Error {
  constructor(public readonly appError: NavigationAppError) {
    super(appError.message);
    this.name = "RouteDataError";
  }
}

export function toNavigationAppError(error: unknown): NavigationAppError {
  if (error instanceof RouteDataError) {
    return error.appError;
  }

  if (error instanceof HttpErrorResponse) {
    const envelope = errorOf(error.error);
    if (envelope) {
      return { code: envelope.code, message: envelope.message, details: envelope.details, cause: error };
    }
  }

  if (error instanceof Error) {
    return {
      code: "internal_error",
      message: error.message,
      cause: error,
    };
  }

  return {
    code: "internal_error",
    message: "Unknown navigation error",
    cause: error,
  };
}
