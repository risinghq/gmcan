import { afterEach, beforeEach, expect, test } from "bun:test";

import { env } from "cloudflare:workers";

import { app } from "../app.js";

const allowAll = env.VISITOR_LIMIT;
let calls: Map<string, number>;

/** Allows two calls per key, as the binding would with a limit of two. */
beforeEach(() => {
  calls = new Map();
  env.VISITOR_LIMIT = {
    limit: async ({ key }) => {
      const count = (calls.get(key) ?? 0) + 1;
      calls.set(key, count);
      return { success: count <= 2 };
    },
  };
});

afterEach(() => {
  env.VISITOR_LIMIT = allowAll;
});

const post = (path: string, visitor: string) =>
  app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", "CF-Connecting-IP": visitor },
    body: JSON.stringify({ email: "nobody@example.test", password: "wrong" }),
  });

test.each(["/admin/auth/login", "/api/email/password-reset/request", "/api/email/contact"])(
  "%s refuses a visitor over the limit and still serves another",
  async (path) => {
    await post(path, "192.0.2.1");
    await post(path, "192.0.2.1");

    const refused = await post(path, "192.0.2.1");
    expect(refused.status).toBe(429);
    expect(((await refused.json()) as any).error.code).toBe("rate_limited");

    expect((await post(path, "192.0.2.2")).status).not.toBe(429);
  },
);

test("a limit on one route leaves the others open", async () => {
  await Promise.all([1, 2, 3].map(() => post("/api/email/contact", "192.0.2.1")));
  expect((await post("/admin/auth/login", "192.0.2.1")).status).toBe(401);
});
