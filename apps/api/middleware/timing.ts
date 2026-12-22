import { TIMING_HEADER } from "@gmcan/contracts/timing";
import type { Context, Next } from "hono";

import { timeRequest } from "../db/timing.js";

/**
 * Reports what a public read waited on. Sign-in and password reset must not use it: their database calls
 * would tell a stranger whether an address is registered.
 */
export async function serverTiming(c: Context, next: Next) {
  c.header(TIMING_HEADER, await timeRequest(next));
}
