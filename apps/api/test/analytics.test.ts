import { beforeAll, expect, test } from "bun:test";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { seedMember, signIn } from "./factories.js";

const PASSWORD = "correct horse battery";
const ADMIN = "analytics.admin@example.test";
const RESEARCHER = "analytics.researcher@example.test";
const OFF = { cloudflare: null, google: null, clarity: null };

const save = (cookie: string, body: unknown) =>
  app.request("/admin/analytics", {
    method: "PUT",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(body),
  });

const published = async () => (await app.request("/api/analytics")).json();

beforeAll(async () => {
  await db.deleteFrom("member").where("email", "in", [ADMIN, RESEARCHER]).execute();
  await db.deleteFrom("analytics").execute();
  await seedMember({ email: ADMIN, password: PASSWORD, roleCode: "administrator" });
  await seedMember({ email: RESEARCHER, password: PASSWORD, roleCode: "researcher" });
});

test("an administrator turns counters on and off for the public site", async () => {
  const admin = await signIn(ADMIN, PASSWORD);
  expect(await published()).toEqual(OFF);

  const settings = { cloudflare: "a".repeat(32), google: "G-ABC123DEF4", clarity: "abcde12345" };
  expect((await save(admin, settings)).status).toBe(200);
  expect(await published()).toEqual(settings);

  expect((await save(admin, OFF)).status).toBe(200);
  expect(await published()).toEqual(OFF);
});

test("an identifier that could carry a script is refused", async () => {
  const admin = await signIn(ADMIN, PASSWORD);

  expect((await save(admin, { ...OFF, google: 'G-ABC123"></script>' })).status).toBe(400);
  expect(await published()).toEqual(OFF);
});

test("a researcher cannot change the counters", async () => {
  const researcher = await signIn(RESEARCHER, PASSWORD);

  expect((await save(researcher, { ...OFF, google: "G-ABC123DEF4" })).status).toBe(403);
});
