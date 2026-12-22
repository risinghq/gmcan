import { sql } from "kysely";

import { db } from "../db/client.js";

const WINDOW_MS = 60 * 1000;

/**
 * Counts one call and returns the visitor's calls to the route in the current minute, which starts at
 * the first call. One statement counts and reads, so calls at the same time cannot share a count.
 */
export async function countCall(route: string, address: string, now = new Date()): Promise<number> {
  const expiresAt = new Date(now.getTime() + WINDOW_MS).toISOString();
  const over = sql`visitor_calls.expiresAt <= ${now.toISOString()}`;
  const { calls } = await db
    .insertInto("visitor_calls")
    .values({ route, visitor: networkOf(address), calls: 1, expiresAt })
    .onConflict((conflict) =>
      conflict.columns(["route", "visitor"]).doUpdateSet({
        calls: sql<number>`case when ${over} then 1 else visitor_calls.calls + 1 end`,
        expiresAt: sql<string>`case when ${over} then ${expiresAt} else visitor_calls.expiresAt end`,
      }),
    )
    .returning("calls")
    .executeTakeFirstOrThrow();
  return calls;
}

export async function sweepExpiredCalls(now = new Date()): Promise<void> {
  await db.deleteFrom("visitor_calls").where("expiresAt", "<=", now.toISOString()).execute();
}

/** An IPv6 connection usually owns a whole /64 and can change address within it, so its /64 counts as one visitor. */
function networkOf(address: string): string {
  if (!address.includes(":")) return address;
  const [head = [], tail = []] = address.split("::").map((part) => part.split(":").filter(Boolean));
  const zeros = Array<string>(Math.max(0, 8 - head.length - tail.length)).fill("0");
  return `${[...head, ...zeros, ...tail].slice(0, 4).join(":")}::/64`;
}
