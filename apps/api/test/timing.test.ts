import { describe, expect, spyOn, test } from "bun:test";

import { errorOf } from "@gmcan/contracts/error";
import { parseTiming, Timing, TIMING_HEADER } from "@gmcan/contracts/timing";
import { Hono } from "hono";

import { app } from "../app.js";
import { onError } from "../middleware/error.js";

const stepsOf = (response: Response) => parseTiming(response.headers.get(TIMING_HEADER));

const post = (path: string, body: unknown) =>
  app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("request timing", () => {
  test("a public read reports its database time inside its total", async () => {
    const [db, total] = stepsOf(await app.request("/api/home"));
    expect(db!.name).toBe("db");
    expect(db!.note).toMatch(/^\d+ calls in \d+ rounds$/);
    expect(total!.name).toBe("total");
    expect(total!.duration).toBeGreaterThanOrEqual(db!.duration);
  });

  test("sign-in and password reset do not report their database calls", async () => {
    const email = "nobody@example.test";
    const login = await post("/admin/auth/login", { email, password: "wrong password" });
    const reset = await post("/api/email/password-reset/request", { email });
    expect([login.headers.has(TIMING_HEADER), reset.headers.has(TIMING_HEADER)]).toEqual([false, false]);
  });

  test("a caller's timing holds the steps of the Worker it called", async () => {
    const timing = new Timing();
    await timing.measureResponse("home", async () => app.request("/api/home"));
    const steps = parseTiming(timing.toHeader());
    expect(steps.map((step) => step.name)).toEqual(["home", "home.db", "home.total", "total"]);
    expect(steps[1]!.start).toBeGreaterThanOrEqual(steps[0]!.start);
  });
});

test("an unexpected error is logged under the traceId of its answer", async () => {
  const logged = spyOn(console, "error").mockImplementation(() => {});
  const failing = new Hono().get("/broken", () => {
    throw new Error("the cause");
  });
  failing.onError(onError);
  const response = await failing.request("/broken");
  const { traceId } = errorOf(await response.json())!;
  expect(logged.mock.calls[0]![0]).toMatchObject({ traceId, method: "GET", path: "/broken", cause: "the cause" });
  logged.mockRestore();
});
