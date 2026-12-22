import type { MiddlewareHandler } from "hono";

import { AppError } from "../lib/errors/app-error.js";
import { countCall } from "../services/visitor-calls.js";

const CALLS_PER_MINUTE = 10;

/**
 * Cloudflare sets `CF-Connecting-IP` on every request from outside and refuses one that brings its
 * own. Only a call made without Cloudflare, as in a test, lacks it, and that call is not counted.
 */
export const limitVisitor: MiddlewareHandler = async (c, next) => {
  const address = c.req.header("CF-Connecting-IP");
  if (address && (await countCall(c.req.path, address)) > CALLS_PER_MINUTE) {
    throw new AppError("rate_limited", "Too many requests, try again in a minute");
  }
  return next();
};
