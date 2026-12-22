import { beforeAll, expect, test } from "bun:test";

import { app } from "../app.js";
import { seedMember, signIn } from "./factories.js";

const PASSWORD = "correct horse battery";
const ADMIN = "email.admin@example.test";
const RESEARCHER = "email.researcher@example.test";

const read = (cookie: string) => app.request("/admin/email", { headers: { cookie } });

const save = (cookie: string, applicationRecipient: string) =>
  app.request("/admin/email", {
    method: "PUT",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ applicationRecipient }),
  });

beforeAll(async () => {
  await seedMember({ email: ADMIN, password: PASSWORD, roleCode: "administrator" });
  await seedMember({ email: RESEARCHER, password: PASSWORD, roleCode: "researcher" });
});

test("an administrator sets and changes who receives the applications", async () => {
  const admin = await signIn(ADMIN, PASSWORD);
  expect(await (await read(admin)).json()).toEqual({ applicationRecipient: null });

  expect((await save(admin, "first@example.test")).status).toBe(200);
  expect((await save(admin, "second@example.test")).status).toBe(200);
  expect((await save(admin, "not an address")).status).toBe(400);

  expect(await (await read(admin)).json()).toEqual({ applicationRecipient: "second@example.test" });
});

test("a researcher can neither read nor change the address", async () => {
  const researcher = await signIn(RESEARCHER, PASSWORD);

  expect((await read(researcher)).status).toBe(403);
  expect((await save(researcher, "mine@example.test")).status).toBe(403);
});
