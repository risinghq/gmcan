import type { z } from "zod";

import { AppError } from "./errors/app-error.js";

/** Stored JSON that is absent or malformed is a data fault, not a client error. */
export function parseStoredJson<T>(raw: string, schema: z.ZodType<T>, field: string): T {
  try {
    return schema.parse(JSON.parse(raw));
  } catch {
    throw new AppError("internal_error", "Malformed stored content", 500, { field });
  }
}
