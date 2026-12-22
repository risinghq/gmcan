import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { sweepExpiredCalls } from "../services/visitor-calls.js";

const LOGIN = "/admin/auth/login";
const CONTACT = "/api/email/contact";

beforeEach(async () => {
  await db.deleteFrom("visitor_calls").execute();
});

afterEach(() => {
  setSystemTime();
});

async function post(path: string, visitor: string) {
  const response = await app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", "CF-Connecting-IP": visitor },
    body: JSON.stringify({ email: "nobody@example.test", password: "wrong" }),
  });
  const body = (await response.json()) as any;
  return { status: response.status, code: body.error?.code };
}

const postTimes = (count: number, path: string, visitor: string) =>
  Promise.all(Array.from({ length: count }, () => post(path, visitor)));

test.each([LOGIN, "/api/email/password-reset/request", CONTACT])(
  "%s refuses a visitor's eleventh call in a minute and still serves another",
  async (path) => {
    const answers = await postTimes(11, path, "192.0.2.1");
    expect(answers.filter(({ status }) => status === 429)).toEqual([{ status: 429, code: "rate_limited" }]);

    expect((await post(path, "192.0.2.2")).status).not.toBe(429);
  },
);

test("a limit on one route leaves the others open", async () => {
  await postTimes(11, CONTACT, "192.0.2.1");
  expect((await post(LOGIN, "192.0.2.1")).status).toBe(401);
});

test("a visitor is served again after a minute", async () => {
  await postTimes(11, LOGIN, "192.0.2.1");
  setSystemTime(new Date(Date.now() + 61_000));
  expect((await post(LOGIN, "192.0.2.1")).status).toBe(401);
});

test("addresses in one IPv6 /64 share a count", async () => {
  await postTimes(10, LOGIN, "2001:db8::1");
  expect((await post(LOGIN, "2001:db8:0:0:a:b:c:d")).status).toBe(429);
  expect((await post(LOGIN, "2001:db8:0:1::1")).status).toBe(401);
});

test("the sweep removes only finished counts", async () => {
  await post(LOGIN, "192.0.2.1");
  setSystemTime(new Date(Date.now() + 61_000));
  await post(LOGIN, "192.0.2.2");

  await sweepExpiredCalls();

  const left = await db.selectFrom("visitor_calls").select("visitor").execute();
  expect(left).toEqual([{ visitor: "192.0.2.2" }]);
});
