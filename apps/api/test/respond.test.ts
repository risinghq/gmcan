import { describe, expect, test } from "bun:test";

import { errorOf } from "@gmcan/contracts/error";
import { Hono } from "hono";
import * as z from "zod";

import { respond } from "../http/respond.js";
import { onError } from "../middleware/error.js";

const Point = z.object({ x: z.number() });

function pointApp(body: unknown) {
  const probe = new Hono();
  probe.onError(onError);
  probe.get("/", (c) => respond(c, Point, body as z.input<typeof Point>));
  return probe;
}

describe("respond", () => {
  test("strips the keys the contract does not declare", async () => {
    const res = await pointApp({ x: 1, passwordHash: "secret" }).request("/");
    expect(await res.json()).toEqual({ x: 1 });
  });

  test("a body that breaks its contract is a 500, not a malformed 200", async () => {
    const res = await pointApp({ x: "one" }).request("/");
    expect(res.status).toBe(500);
    expect(errorOf(await res.json())?.code).toBe("internal_error");
  });
});
