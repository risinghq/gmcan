import { describe, expect, test } from "bun:test";

import { ErrorEnvelopeSchema } from "@gmcan/contracts/error";
import { Glob } from "bun";
import { Hono } from "hono";
import { z } from "zod";

import { respond } from "../lib/respond.js";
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
    expect(ErrorEnvelopeSchema.parse(await res.json()).error.code).toBe("internal_error");
  });

  test("no route writes a JSON body without its contract", async () => {
    const bare: string[] = [];
    for await (const path of new Glob("routes/**/*.ts").scan({ cwd: `${import.meta.dir}/..` })) {
      const source = await Bun.file(`${import.meta.dir}/../${path}`).text();
      if (/\bc\.json\(/.test(source)) bare.push(path);
    }
    expect(bare).toEqual([]);
  });
});
