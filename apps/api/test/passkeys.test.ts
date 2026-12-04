import { beforeAll, describe, expect, test } from "bun:test";

import { LoginResponseSchema, PasskeyOptionsSchema } from "@gmcan/contracts/admin";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { softPasskey } from "./authenticator.js";
import { seedMember, signIn } from "./factories.js";

const ORIGIN = "http://localhost:4200";
const PASSWORD = "correct horse battery";

type Device = Awaited<ReturnType<typeof softPasskey>>;

function post(path: string, cookie?: string, body?: unknown) {
  return app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...(cookie && { cookie }) },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
}

async function options(path: string, cookie?: string) {
  const res = await post(path, cookie);
  expect(res.status).toBe(200);
  return PasskeyOptionsSchema.parse(await res.json());
}

async function enrol(cookie: string, device: Device) {
  const { challengeId, options: start } = await options("/admin/account/passkeys/options", cookie);
  return post("/admin/account/passkeys", cookie, { challengeId, credential: await device.create(start.challenge) });
}

async function passkeySignIn(device: Device) {
  const { challengeId, options: start } = await options("/admin/auth/passkey/options");
  return post("/admin/auth/passkey", undefined, { challengeId, credential: await device.get(start.challenge) });
}

async function member(email: string) {
  const id = await seedMember({ email, password: PASSWORD, isActive: 1 });
  return { id, cookie: await signIn(email, PASSWORD) };
}

describe("passkeys", () => {
  let ana: { id: number; cookie: string };
  let beto: { id: number; cookie: string };

  beforeAll(async () => {
    ana = await member("ana.passkey@example.test");
    beto = await member("beto.passkey@example.test");
  });

  test("a member adds a passkey and signs in with it, without a password", async () => {
    const device = await softPasskey(ORIGIN);
    expect((await enrol(ana.cookie, device)).status).toBe(200);

    const login = await passkeySignIn(device);
    expect(login.status).toBe(200);
    const { user } = LoginResponseSchema.parse(await login.json());
    expect(user.id).toBe(ana.id);

    const cookie = login.headers.get("set-cookie")!.split(";")[0]!;
    const list = await app.request("/admin/account/passkeys", { headers: { cookie } });
    const [passkey] = (await list.json()) as { id: string; lastUsedAt: string | null }[];
    expect(passkey).toMatchObject({ id: device.id, lastUsedAt: expect.any(String) });
  });

  test("a sign-in challenge answers once", async () => {
    const device = await softPasskey(ORIGIN);
    await enrol(ana.cookie, device);

    const { challengeId, options: start } = await options("/admin/auth/passkey/options");
    const answer = { challengeId, credential: await device.get(start.challenge) };
    expect((await post("/admin/auth/passkey", undefined, answer)).status).toBe(200);
    expect((await post("/admin/auth/passkey", undefined, answer)).status).toBe(401);
  });

  test("a passkey made for another site does not sign in", async () => {
    const device = await softPasskey(ORIGIN);
    await enrol(ana.cookie, device);
    const impostor = await softPasskey("https://gmcan.example.test");

    const { challengeId, options: start } = await options("/admin/auth/passkey/options");
    const forged = { ...(await impostor.get(start.challenge)), id: device.id, rawId: device.id };
    expect((await post("/admin/auth/passkey", undefined, { challengeId, credential: forged })).status).toBe(401);
  });

  test("another member's enrolment challenge is refused", async () => {
    const device = await softPasskey(ORIGIN);
    const { challengeId, options: start } = await options("/admin/account/passkeys/options", ana.cookie);
    const answer = { challengeId, credential: await device.create(start.challenge) };

    expect((await post("/admin/account/passkeys", beto.cookie, answer)).status).toBe(400);
    expect((await post("/admin/account/passkeys", ana.cookie, answer)).status).toBe(200);
  });

  test("a member removes only their own passkeys", async () => {
    const device = await softPasskey(ORIGIN);
    await enrol(beto.cookie, device);
    const remove = (cookie: string) =>
      app.request(`/admin/account/passkeys/${device.id}`, { method: "DELETE", headers: { cookie } });

    await remove(ana.cookie);
    expect((await passkeySignIn(device)).status).toBe(200);

    await remove(beto.cookie);
    expect((await passkeySignIn(device)).status).toBe(401);
  });

  test("a deactivated member's passkey does not sign in", async () => {
    const carla = await member("carla.passkey@example.test");
    const device = await softPasskey(ORIGIN);
    await enrol(carla.cookie, device);

    await db.updateTable("member").set({ isActive: 0 }).where("id", "=", carla.id).execute();
    expect((await passkeySignIn(device)).status).toBe(401);
  });
});
