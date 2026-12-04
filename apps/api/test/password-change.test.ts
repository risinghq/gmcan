import { beforeEach, describe, expect, test } from "bun:test";

import { errorOf } from "@gmcan/contracts/error";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { issueResetToken } from "../services/account/password-reset.js";
import { seedMember, signIn } from "./factories.js";

const PASSWORD = "correct horse battery";
const NEW_PASSWORD = "a brand new password";

const ADMIN = "admin@example.test";
const ANA = "ana.torres@example.test";
const LUIS = "luis.rojas@example.test";

let ids: Record<string, number> = {};

beforeEach(async () => {
  await db.deleteFrom("session").execute();
  await db.deleteFrom("news").execute();
  await db.deleteFrom("asset").execute();
  await db.deleteFrom("member").execute();
  ids = {
    [ADMIN]: await seedMember({ email: ADMIN, password: PASSWORD, roleCode: "administrator" }),
    [ANA]: await seedMember({ email: ANA, password: PASSWORD }),
    [LUIS]: await seedMember({ email: LUIS, password: PASSWORD }),
  };
});

function send(method: string, path: string, body?: unknown, cookie?: string) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const isSignedIn = async (cookie: string) => (await send("GET", "/admin/account/me", undefined, cookie)).status === 200;

describe("a member changing their own password", () => {
  test("keeps the session that made the change and ends their others", async () => {
    const laptop = await signIn(ANA, PASSWORD);
    const phone = await signIn(ANA, PASSWORD);
    const someoneElse = await signIn(LUIS, PASSWORD);

    const res = await send(
      "PUT",
      "/admin/account/password",
      { currentPassword: PASSWORD, password: NEW_PASSWORD },
      laptop,
    );
    expect(res.status).toBe(200);

    expect(await isSignedIn(laptop)).toBe(true);
    expect(await isSignedIn(phone)).toBe(false);
    expect(await isSignedIn(someoneElse)).toBe(true);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: PASSWORD })).status).toBe(401);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: NEW_PASSWORD })).status).toBe(200);
  });

  test("is refused when the current password is wrong or missing, and nothing changes", async () => {
    const laptop = await signIn(ANA, PASSWORD);
    const phone = await signIn(ANA, PASSWORD);

    const wrong = await send(
      "PUT",
      "/admin/account/password",
      { currentPassword: "a guess", password: NEW_PASSWORD },
      laptop,
    );
    expect(wrong.status).toBe(400);
    expect(errorOf(await wrong.json())).toMatchObject({
      code: "invalid_request",
      details: [{ path: ["currentPassword"] }],
    });
    expect((await send("PUT", "/admin/account/password", { password: NEW_PASSWORD }, laptop)).status).toBe(400);

    expect(await isSignedIn(laptop)).toBe(true);
    expect(await isSignedIn(phone)).toBe(true);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: PASSWORD })).status).toBe(200);
  });
});

describe("an administrator changing another member's password", () => {
  test("ends every session of that member and no one else's", async () => {
    const admin = await signIn(ADMIN, PASSWORD);
    const laptop = await signIn(ANA, PASSWORD);
    const phone = await signIn(ANA, PASSWORD);
    const someoneElse = await signIn(LUIS, PASSWORD);

    const res = await send("PUT", `/admin/members/${ids[ANA]}/password`, { password: NEW_PASSWORD }, admin);
    expect(res.status).toBe(200);

    expect(await isSignedIn(laptop)).toBe(false);
    expect(await isSignedIn(phone)).toBe(false);
    expect(await isSignedIn(admin)).toBe(true);
    expect(await isSignedIn(someoneElse)).toBe(true);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: PASSWORD })).status).toBe(401);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: NEW_PASSWORD })).status).toBe(200);
  });

  test("cannot set their own password this way, which would skip the current-password check", async () => {
    const here = await signIn(ADMIN, PASSWORD);
    const elsewhere = await signIn(ADMIN, PASSWORD);

    const res = await send("PUT", `/admin/members/${ids[ADMIN]}/password`, { password: NEW_PASSWORD }, here);
    expect(res.status).toBe(403);

    expect(await isSignedIn(elsewhere)).toBe(true);
    expect((await send("POST", "/admin/auth/login", { email: ADMIN, password: PASSWORD })).status).toBe(200);
  });

  test("changes nothing for an unknown member", async () => {
    const admin = await signIn(ADMIN, PASSWORD);
    const ana = await signIn(ANA, PASSWORD);

    const res = await send("PUT", "/admin/members/999999/password", { password: NEW_PASSWORD }, admin);
    expect(res.status).toBe(404);
    expect(errorOf(await res.json())).toMatchObject({ code: "not_found", status: 404 });
    expect(await isSignedIn(ana)).toBe(true);
  });
});

const post = (path: string, body: unknown) => send("POST", path, body);
const outstanding = async (memberId: number) =>
  db.selectFrom("password_reset").select("memberId").where("memberId", "=", memberId).execute();
const idOf = async (email: string) =>
  (await db.selectFrom("member").select("id").where("email", "=", email).executeTakeFirstOrThrow()).id;

describe("a password change while a reset link is outstanding", () => {
  test("a member changing their own password spends the link", async () => {
    const ana = await idOf(ANA);
    const luis = await idOf(LUIS);
    const token = await issueResetToken(ana);
    await issueResetToken(luis);
    const cookie = await signIn(ANA, PASSWORD);

    expect(
      (await send("PUT", "/admin/account/password", { currentPassword: PASSWORD, password: NEW_PASSWORD }, cookie))
        .status,
    ).toBe(200);

    expect(await outstanding(ana)).toEqual([]);
    expect(await outstanding(luis)).toHaveLength(1);
    expect((await post("/api/email/password-reset/verify", { token })).status).toBe(400);
    const confirm = await post("/api/email/password-reset/confirm", { token, newPassword: "an attacker password" });
    expect(confirm.status).toBe(400);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: NEW_PASSWORD })).status).toBe(200);
  });

  test("an administrator setting the password spends the link", async () => {
    const ana = await idOf(ANA);
    const token = await issueResetToken(ana);
    const admin = await signIn(ADMIN, PASSWORD);

    const res = await send("PUT", `/admin/members/${ids[ANA]}/password`, { password: NEW_PASSWORD }, admin);
    expect(res.status).toBe(200);

    expect(await outstanding(ana)).toEqual([]);
    expect(
      (await post("/api/email/password-reset/confirm", { token, newPassword: "an attacker password" })).status,
    ).toBe(400);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: NEW_PASSWORD })).status).toBe(200);
  });
});

describe("a password being set", () => {
  test("is refused under 8 characters on every route that sets one, and nothing changes", async () => {
    const admin = await signIn(ADMIN, PASSWORD);
    const ana = await signIn(ANA, PASSWORD);
    const token = await issueResetToken(await idOf(ANA));

    expect(
      (await send("PUT", "/admin/account/password", { currentPassword: PASSWORD, password: "short" }, ana)).status,
    ).toBe(400);
    const adminSet = await send("PUT", `/admin/members/${ids[ANA]}/password`, { password: "short" }, admin);
    expect(adminSet.status).toBe(400);
    expect((await post("/api/email/password-reset/confirm", { token, newPassword: "short" })).status).toBe(400);

    expect(await isSignedIn(ana)).toBe(true);
    expect((await post("/api/email/password-reset/verify", { token })).status).toBe(200);
    expect((await send("POST", "/admin/auth/login", { email: ANA, password: PASSWORD })).status).toBe(200);
  });
});
