import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { storedPasswordHash } from "./fixtures.js";

const PASSWORD = "correct horse battery";
const ADMIN = "version.admin@example.test";
const SEEDED_AT = "2026-01-01T00:00:00.000Z";

let admin = "";

async function version(): Promise<string> {
  const res = await app.request("/api/content-version");
  expect(res.status).toBe(200);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  return ((await res.json()) as { version: string }).version;
}

function send(method: string, path: string, body: unknown) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", cookie: admin },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  await db
    .insertInto("member")
    .values({
      dni: "40000601",
      slug: "version-admin",
      email: ADMIN,
      passwordHash: await storedPasswordHash(PASSWORD),
      firstName: "Version",
      lastName: "Admin",
      maternalName: null,
      birthDate: null,
      isActive: 1,
      roleCode: "administrator",
      memberTypeCode: "researcher",
      prefixCode: null,
      genderCode: null,
      createdAt: SEEDED_AT,
      updatedAt: SEEDED_AT,
    })
    .execute();

  const login = await send("POST", "/admin/auth/login", { email: ADMIN, password: PASSWORD });
  expect(login.status).toBe(200);
  admin = login.headers.get("set-cookie")!.split(";")[0]!;
});

afterAll(async () => {
  await db.deleteFrom("member").where("email", "=", ADMIN).execute();
});

describe("content version", () => {
  test("a successful admin write changes it", async () => {
    const before = await version();
    expect(before).toMatch(/^[0-9a-f]{16}$/);

    expect((await send("POST", "/admin/auth/login", { email: ADMIN, password: PASSWORD })).status).toBe(200);
    expect(await version()).not.toBe(before);
  });

  test("a refused admin write leaves it alone", async () => {
    const before = await version();
    const res = await send("POST", "/admin/news", {});
    expect(res.status).toBe(400);
    expect(await version()).toBe(before);
  });

  test("a read leaves it alone", async () => {
    const before = await version();
    expect((await app.request("/admin/news", { headers: { cookie: admin } })).status).toBe(200);
    expect(await version()).toBe(before);
  });
});
