import { env } from "cloudflare:workers";
import type { MiddlewareHandler } from "hono";

import { AppError } from "../lib/errors/app-error.js";

/**
 * Counts calls per route and visitor address, so one visitor cannot block another. Cloudflare sets
 * `CF-Connecting-IP` itself, and the web Worker's service binding passes it on.
 */
export const limitVisitor: MiddlewareHandler = async (c, next) => {
  const visitor = c.req.header("CF-Connecting-IP") ?? "unknown";
  const { success } = await env.VISITOR_LIMIT.limit({ key: `${c.req.path} ${visitor}` });
  if (!success) throw new AppError("rate_limited", "Too many requests, try again in a minute");
  return next();
};
