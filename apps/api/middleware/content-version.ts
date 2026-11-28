import type { Context, Next } from "hono";

import { bumpContentVersion } from "../services/content-version.service.js";

/** Any successful admin write may change what the public site shows. */
export async function bumpContentVersionOnWrite(c: Context, next: Next) {
  await next();
  if (c.req.method !== "GET" && c.req.method !== "HEAD" && c.res.status < 400) await bumpContentVersion();
}
