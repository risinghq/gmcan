import { beforeAll, describe, expect, test } from "bun:test";

import type { AdminAbout, AdminGroup, AboutTranslation, GroupTranslation } from "@gmcan/contracts/admin";
import {
  PublicAboutSchema,
  PublicEquipmentSchema,
  PublicGroupSchema,
  PublicSoftwareSchema,
} from "@gmcan/contracts/public";
import { z } from "zod";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { storedPasswordHash } from "./fixtures.js";

const PASSWORD = "correct horse battery";
const ADMIN = "group.admin@example.test";
const SEEDED_AT = "2026-01-01T00:00:00.000Z";

let admin = "";
let groupId = 0;
let aboutId = 0;

function send(method: string, path: string, body?: unknown) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", cookie: admin },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function adminGroup(): Promise<AdminGroup> {
  const res = await send("GET", "/admin/group");
  expect(res.status).toBe(200);
  const group = ((await res.json()) as AdminGroup[]).find((row) => row.id === groupId);
  expect(group).toBeDefined();
  return group!;
}

async function adminAbout(): Promise<AdminAbout> {
  const res = await send("GET", `/admin/group/${groupId}/about`);
  expect(res.status).toBe(200);
  const [about] = (await res.json()) as AdminAbout[];
  return about!;
}

async function readPublic(path: string): Promise<unknown> {
  const res = await app.request(path, { headers: { "accept-language": "es" } });
  expect(res.status).toBe(200);
  return res.json();
}

function groupText(summary: string): GroupTranslation {
  return {
    summary,
    facilities: `${summary} labs`,
    publicationsSection: `${summary} papers`,
    projectsSection: `${summary} projects`,
  };
}

function aboutText(description: string): AboutTranslation {
  return {
    lead: `${description} lead`,
    description,
    photoCaption: `${description} caption`,
    objectives: ["one", "two"],
    servicesLead: `${description} services`,
    services: [{ title: `${description} service`, description: "Simulation" }],
  };
}

beforeAll(async () => {
  await db
    .insertInto("member")
    .values({
      dni: "40000401",
      slug: "m-40000401",
      email: ADMIN,
      passwordHash: await storedPasswordHash(PASSWORD),
      firstName: "Group",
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
  const group = await db
    .insertInto("research_group")
    .values({
      slug: "group-test",
      shortName: "GT",
      fullName: "Group Test",
      address: "Av. Universitaria 1801",
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      createdAt: SEEDED_AT,
      updatedAt: SEEDED_AT,
    })
    .executeTakeFirstOrThrow();
  groupId = Number(group.insertId);
  const about = await db
    .insertInto("about")
    .values({ groupId, createdAt: SEEDED_AT, updatedAt: SEEDED_AT })
    .executeTakeFirstOrThrow();
  aboutId = Number(about.insertId);

  const login = await app.request("/admin/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: ADMIN, password: PASSWORD }),
  });
  expect(login.status).toBe(200);
  admin = login.headers.get("set-cookie")!.split(";")[0]!;
});

describe("admin group", () => {
  test("a saved group keeps every field in every locale", async () => {
    const body = {
      email: "lab@example.test",
      phone: "+51 1 555",
      translations: { es: groupText("Grupo"), en: groupText("Group") },
    };
    expect((await send("PUT", `/admin/group/${groupId}`, body)).status).toBe(200);

    const group = await adminGroup();
    expect({ email: group.email, phone: group.phone, translations: group.translations }).toEqual(body);
  });

  test("saving one section no longer erases the others", async () => {
    const first = {
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      translations: { es: groupText("Uno"), en: groupText("One") },
    };
    expect((await send("PUT", `/admin/group/${groupId}`, first)).status).toBe(200);
    const second = { ...first, translations: { ...first.translations, en: { ...groupText("One"), summary: "Two" } } };
    expect((await send("PUT", `/admin/group/${groupId}`, second)).status).toBe(200);

    expect((await adminGroup()).translations).toEqual(second.translations);
  });

  test("refuses a blank section, a blank phone or a malformed email", async () => {
    const body = {
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      translations: { es: groupText("Grupo"), en: groupText("Group") },
    };
    const blankSection = {
      ...body,
      translations: { ...body.translations, es: { ...groupText("Grupo"), facilities: "  " } },
    };

    const bad = [blankSection, { ...body, phone: " " }, { ...body, email: "lab" }];
    const statuses = await Promise.all(bad.map(async (b) => (await send("PUT", `/admin/group/${groupId}`, b)).status));
    expect(statuses).toEqual([400, 400, 400]);
  });

  test("refuses a group without every locale or with an empty summary", async () => {
    const missing = await send("PUT", `/admin/group/${groupId}`, {
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      translations: { es: groupText("Grupo") },
    });
    expect(missing.status).toBe(400);

    const blank = await send("PUT", `/admin/group/${groupId}`, {
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      translations: { es: groupText("Grupo"), en: groupText(" ") },
    });
    expect(blank.status).toBe(400);
  });

  test("an unknown group is not found", async () => {
    const res = await send("PUT", "/admin/group/999999", {
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      translations: { es: groupText("Grupo"), en: groupText("Group") },
    });
    expect(res.status).toBe(404);
  });
});

describe("public group", () => {
  test("the group, software and equipment match their contracts", async () => {
    const software = await db
      .insertInto("software")
      .values({ groupId, moreInfo: null, createdAt: SEEDED_AT, updatedAt: SEEDED_AT })
      .executeTakeFirstOrThrow();
    await db
      .insertInto("software_translation")
      .values([
        { softwareId: Number(software.insertId), locale: "es", name: "Modelo", description: "Un modelo" },
        { softwareId: Number(software.insertId), locale: "en", name: "Model", description: "A model" },
      ])
      .execute();
    await db
      .insertInto("equipment")
      .values({
        groupId,
        name: "Node",
        cpu: "64 cores",
        gpu: null,
        ram: "256 GB",
        storage: "4 TB",
        createdAt: SEEDED_AT,
        updatedAt: SEEDED_AT,
      })
      .execute();
    const body = {
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      translations: { es: groupText("Grupo"), en: groupText("Group") },
    };
    expect((await send("PUT", `/admin/group/${groupId}`, body)).status).toBe(200);

    PublicGroupSchema.parse(await readPublic("/api/group"));
    expect(z.array(PublicSoftwareSchema).parse(await readPublic(`/api/group/${groupId}/software`))).toMatchObject([
      { name: "Modelo", description: "Un modelo" },
    ]);
    expect(z.array(PublicEquipmentSchema).parse(await readPublic(`/api/group/${groupId}/equipment`))).toMatchObject([
      { name: "Node", gpu: null },
    ]);
  });
});

describe("admin about", () => {
  test("a saved about page reads back in every locale and on the public site", async () => {
    const translations = { es: aboutText("Nosotros"), en: aboutText("About us") };
    expect((await send("PUT", `/admin/group/about/${aboutId}`, { translations })).status).toBe(200);

    expect((await adminAbout()).translations).toEqual(translations);
    const pub = await app.request(`/api/group/${groupId}/about`, { headers: { "accept-language": "en" } });
    expect(pub.status).toBe(200);
    const [page] = z.array(PublicAboutSchema).parse(await pub.json());
    expect(page).toMatchObject(translations.en);
  });

  test("refuses an about page with an empty description", async () => {
    const res = await send("PUT", `/admin/group/about/${aboutId}`, {
      translations: { es: aboutText("Nosotros"), en: { ...aboutText("About"), description: "" } },
    });
    expect(res.status).toBe(400);
  });

  test("refuses a service with a blank title", async () => {
    const res = await send("PUT", `/admin/group/about/${aboutId}`, {
      translations: {
        es: aboutText("Nosotros"),
        en: { ...aboutText("About"), services: [{ title: "  ", description: "Simulation" }] },
      },
    });
    expect(res.status).toBe(400);
  });

  test("an unknown about page is not found", async () => {
    const res = await send("PUT", "/admin/group/about/999999", {
      translations: { es: aboutText("Nosotros"), en: aboutText("About") },
    });
    expect(res.status).toBe(404);
  });

  test("an anonymous request may not save", async () => {
    const res = await app.request(`/admin/group/about/${aboutId}`, { method: "PUT" });
    expect(res.status).toBe(401);
  });
});
