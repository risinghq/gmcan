import type { Context, Next } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

import { env } from "../config/env.js";
import { unauthorized } from "../lib/errors/app-error.js";
import { createSession, destroySession, SESSION_MAX_AGE_MS, touchSession } from "../services/session.js";
import { AUTH_EXEMPT_PATHS } from "./auth-exempt.js";

declare module "hono" {
  interface ContextVariableMap {
    sessionId: string;
    memberId: number;
    email: string;
  }
}

const COOKIE = "sid";

export async function startSession(c: Context, memberId: number): Promise<void> {
  setCookie(c, COOKIE, await createSession(memberId), {
    httpOnly: true,
    sameSite: "Strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_MS / 1000,
    secure: env.NODE_ENV === "production",
  });
}

export async function endSession(c: Context): Promise<void> {
  const id = getCookie(c, COOKIE);
  if (id) await destroySession(id);
  deleteCookie(c, COOKIE, { path: "/" });
}

export const requireSession = async (c: Context, next: Next) => {
  if (AUTH_EXEMPT_PATHS.has(c.req.path)) return next();

  const id = getCookie(c, COOKIE);
  if (!id) throw unauthorized();

  const session = await touchSession(id);
  if (!session) throw unauthorized();

  c.set("sessionId", id);
  c.set("memberId", session.memberId);
  c.set("email", session.email);
  await next();
};
