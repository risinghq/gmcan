import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import type { PublicNewsListResponse } from "@gmcan/contracts/public";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { seedArticle, seedMember, seedNews, seedProject, signIn } from "./factories.js";

const PASSWORD = "correct horse battery";
const ADMIN = "refs.admin@example.test";
const RESEARCHER = "refs.researcher@example.test";

let admin = "";
let researcher = "";

function send(method: string, path: string, body?: unknown, cookie?: string) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

beforeAll(async () => {
  await seedMember({ email: ADMIN, password: PASSWORD, roleCode: "administrator" });
  await seedMember({ email: RESEARCHER, password: PASSWORD });
  admin = await signIn(ADMIN, PASSWORD);
  researcher = await signIn(RESEARCHER, PASSWORD);
});

/** An article that cites the journal, which holds a restrict reference to it. */
async function citeJournal(journalId: number) {
  const id = await seedArticle();
  await db.updateTable("publication").set({ journalId }).where("id", "=", id).execute();
}

function named(es: string, en: string) {
  return { translations: { es: { name: es }, en: { name: en } } };
}

async function codeOf(res: Response) {
  return ((await res.json()) as { error: { code: string } }).error.code;
}

async function clearReferenceData() {
  await db.deleteFrom("publication").execute();
  await db.deleteFrom("event").execute();
  await db.deleteFrom("university").execute();
  await db.deleteFrom("journal").execute();
  await db.deleteFrom("project").execute();
  await db.deleteFrom("funding_source").execute();
}

beforeEach(clearReferenceData);

describe("events", () => {
  const translations = {
    es: { name: "Congreso Andino", city: "Lima", country: "Perú" },
    en: { name: "Andean Congress", city: "Lima", country: "Peru" },
  };

  test("an event created in the admin reads back in each locale and publicly", async () => {
    const created = await send("POST", "/admin/events", { translations }, admin);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };

    const detail = await send("GET", `/admin/events/${id}`, undefined, admin);
    expect(await detail.json()).toEqual({
      id,
      translations: {
        es: { name: "Congreso Andino", city: "Lima", country: "Perú" },
        en: { name: "Andean Congress", city: "Lima", country: "Peru" },
      },
      inUse: false,
    });

    expect(await (await send("GET", "/admin/events", undefined, admin)).json()).toEqual([
      { id, name: "Congreso Andino", city: "Lima", country: "Perú" },
    ]);
    expect(await (await app.request("/api/events")).json()).toEqual([
      { id, name: "Congreso Andino", city: "Lima", country: "Perú" },
    ]);
    expect(await (await app.request(`/api/events/${id}`)).json()).toEqual({
      id,
      name: "Congreso Andino",
      city: "Lima",
      country: "Perú",
    });
  });

  test("an update replaces the translations and a delete removes the event", async () => {
    const { id } = (await (await send("POST", "/admin/events", { translations }, admin)).json()) as { id: number };
    const renamed = { ...translations, es: { name: "Congreso Andino 2027", city: "Cusco", country: "Perú" } };

    const updated = await send("PUT", `/admin/events/${id}`, { translations: renamed }, admin);
    expect(await updated.json()).toEqual({ status: 1 });
    expect(await (await app.request(`/api/events/${id}`)).json()).toMatchObject({ name: "Congreso Andino 2027" });

    expect(await (await send("DELETE", `/admin/events/${id}`, undefined, admin)).json()).toEqual({ status: 1 });
    expect((await app.request(`/api/events/${id}`)).status).toBe(404);
    expect((await send("GET", `/admin/events/${id}`, undefined, admin)).status).toBe(404);
  });

  test("a researcher cannot write events", async () => {
    expect((await send("POST", "/admin/events", { translations }, researcher)).status).toBe(403);
  });
});

describe("reference data", () => {
  test("the public lookup carries every seeded reference list", async () => {
    const lookup = (await (await app.request("/api/lookup")).json()) as Record<string, unknown[]>;
    for (const key of [
      "memberTypes",
      "publicationKinds",
      "thesisKinds",
      "newsKinds",
      "currencies",
      "roles",
      "genders",
      "prefixes",
    ]) {
      expect(lookup[key]!.length).toBeGreaterThan(0);
    }
    expect(lookup.memberTypes).toContainEqual({
      code: "researcher",
      name: expect.any(String),
      nameSingular: expect.any(String),
    });
  });

  test("a journal goes through create, read, update and delete", async () => {
    const created = await send("POST", "/admin/ref/journal", { name: "Revista Andina" }, admin);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };

    expect(await (await send("GET", `/admin/ref/journal/${id}`, undefined, admin)).json()).toMatchObject({
      id,
      name: "Revista Andina",
    });
    expect((await send("PUT", `/admin/ref/journal/${id}`, { name: "Revista" }, admin)).status).toBe(200);
    expect(await (await send("GET", "/admin/ref/journal", undefined, admin)).json()).toEqual([
      expect.objectContaining({ id, name: "Revista" }),
    ]);
    expect((await send("DELETE", `/admin/ref/journal/${id}`, undefined, admin)).status).toBe(200);
    expect((await send("GET", `/admin/ref/journal/${id}`, undefined, admin)).status).toBe(404);
  });

  test("a university goes through create, read, update and delete", async () => {
    const translations = { es: { name: "Universidad de Lima" }, en: { name: "University of Lima" } };
    const created = await send("POST", "/admin/ref/university", { translations }, admin);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };

    expect(await (await send("GET", `/admin/ref/university/${id}`, undefined, admin)).json()).toEqual({
      id,
      translations,
      inUse: false,
    });

    const renamed = { ...translations, es: { name: "U. de Lima" } };
    expect((await send("PUT", `/admin/ref/university/${id}`, { translations: renamed }, admin)).status).toBe(200);
    expect(await (await send("GET", "/admin/ref/university", undefined, admin)).json()).toEqual([
      { id, translations: renamed },
    ]);

    expect((await send("DELETE", `/admin/ref/university/${id}`, undefined, admin)).status).toBe(200);
    expect((await send("GET", `/admin/ref/university/${id}`, undefined, admin)).status).toBe(404);
  });

  test("a journal an article cites cannot be deleted", async () => {
    const { id } = (await (await send("POST", "/admin/ref/journal", { name: "Revista" }, admin)).json()) as {
      id: number;
    };
    await citeJournal(id);

    const res = await send("DELETE", `/admin/ref/journal/${id}`, undefined, admin);
    expect(res.status).toBe(409);
    expect(await (await send("GET", `/admin/ref/journal/${id}`, undefined, admin)).json()).toMatchObject({
      inUse: true,
    });
  });

  test("funding sources list by name, and one a project uses cannot be deleted", async () => {
    const path = "/admin/ref/funding-source";
    const add = async (name: string) =>
      ((await (await send("POST", path, { name }, admin)).json()) as { id: number }).id;
    const vrip = await add("VRIP");
    const concytec = await add("CONCYTEC");
    await seedProject({ code: "PRJ-FUNDED", fundingSourceId: vrip });

    expect((await send("PUT", `${path}/${concytec}`, { name: "Concytec" }, admin)).status).toBe(200);
    expect(await (await send("GET", path, undefined, admin)).json()).toEqual([
      { id: concytec, name: "Concytec" },
      { id: vrip, name: "VRIP" },
    ]);

    const duplicate = await send("POST", path, { name: "VRIP" }, admin);
    expect(await codeOf(duplicate)).toBe("conflict");
    const refused = await send("DELETE", `${path}/${vrip}`, undefined, admin);
    expect(await codeOf(refused)).toBe("in_use");
    expect(await (await send("GET", `${path}/${vrip}`, undefined, admin)).json()).toMatchObject({ inUse: true });

    expect((await send("DELETE", `${path}/${concytec}`, undefined, admin)).status).toBe(200);
    expect((await send("GET", `${path}/${concytec}`, undefined, admin)).status).toBe(404);
  });

  test("a renamed news category names its news everywhere, and one in use cannot be deleted", async () => {
    const path = "/admin/ref/news-kind";
    const created = await send("POST", path, named("Convocatoria", "Call"), admin);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };
    const newsId = await seedNews({ authorId: await seedMember(), newsKindId: id });

    expect(await codeOf(await send("POST", path, named("Convocatoria", "Notice"), admin))).toBe("conflict");
    expect((await send("PUT", `${path}/${id}`, named("Becas", "Grants"), admin)).status).toBe(200);
    const found = (await (await app.request("/api/news?q=becas")).json()) as PublicNewsListResponse;
    expect(found.items.map((item) => item.id)).toEqual([newsId]);
    expect(found.kinds).toContainEqual({ id, name: "Becas", count: 1 });

    expect(await codeOf(await send("DELETE", `${path}/${id}`, undefined, admin))).toBe("in_use");
    expect(await (await send("GET", `${path}/${id}`, undefined, admin)).json()).toMatchObject({ inUse: true });
    await db.deleteFrom("news").execute();
    expect((await send("DELETE", `${path}/${id}`, undefined, admin)).status).toBe(200);
    expect((await send("GET", `${path}/${id}`, undefined, admin)).status).toBe(404);
  });

  test("a researcher reads reference data and cannot write it", async () => {
    expect((await send("GET", "/admin/ref/journal", undefined, researcher)).status).toBe(200);
    expect((await send("POST", "/admin/ref/journal", { name: "X" }, researcher)).status).toBe(403);
  });
});
