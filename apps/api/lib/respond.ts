import { CreatedSchema, OkStatusSchema } from "@gmcan/contracts/public";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { JSONValue } from "hono/utils/types";
import type { z } from "zod";

/**
 * Every JSON body leaves through its contract schema. Keys the contract does not declare are
 * stripped, and a body that breaks the contract throws, which the error middleware turns into a
 * 500.
 */
export function respond<S extends z.ZodType>(c: Context, schema: S, body: z.input<S>, status?: ContentfulStatusCode) {
  return c.json(schema.parse(body) as JSONValue, status);
}

export const OK = { status: 1 } as const;

export function ok(c: Context) {
  return respond(c, OkStatusSchema, OK);
}

export function created(c: Context, id: number) {
  return respond(c, CreatedSchema, { id }, 201);
}
