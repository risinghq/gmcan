import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { AccountSchema, LoginResponseSchema } from "@gmcan/contracts/admin";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { storedPasswordHash } from "./fixtures.js";

const PASSWORD = "correct horse battery";
const EMAIL = "account.view@example.test";

beforeAll(async () => {
  await db
    .insertInto("member")
    .values({
      dni: "40000501",
      slug: "m-40000501",
      email: EMAIL,
      passwordHash: await storedPasswordHash(PASSWORD),
      firstName: "Rosa",
      lastName: "Quispe",
      maternalName: null,
      birthDate: "1990-04-01",
      isActive: 1,
      roleCode: "researcher",
      memberTypeCode: "researcher",
      prefixCode: "dra",
      genderCode: "female",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    })
    .execute();
});

afterAll(async () => {
  await db.deleteFrom("member").where("email", "=", EMAIL).execute();
});

describe("the signed-in account", () => {
  test("sign-in and account/me return the account contract and nothing more", async () => {
    const login = await app.request("/admin/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
    });
    expect(login.status).toBe(200);
    const { user } = LoginResponseSchema.strict().parse(await login.json());
    expect(AccountSchema.strict().parse(user)).toMatchObject({ firstName: "Rosa", prefixCode: "dra" });
    expect(user.capabilities).toContain("publications.write");

    const cookie = login.headers.get("set-cookie")!.split(";")[0]!;
    const me = await app.request("/admin/account/me", { headers: { cookie } });
    expect(me.status).toBe(200);
    expect(AccountSchema.strict().parse(await me.json())).toEqual(user);
  });
});
