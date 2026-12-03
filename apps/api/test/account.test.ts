import { beforeAll, describe, expect, test } from "bun:test";

import { AccountSchema, LoginResponseSchema } from "@gmcan/contracts/admin";

import { app } from "../app.js";
import { seedMember } from "./factories.js";

const PASSWORD = "correct horse battery";
const EMAIL = "account.view@example.test";

beforeAll(async () => {
  await seedMember({
    email: EMAIL,
    password: PASSWORD,
    firstName: "Rosa",
    lastName: "Quispe",
    birthDate: "1990-04-01",
    prefixCode: "dra",
    genderCode: "female",
  });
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
