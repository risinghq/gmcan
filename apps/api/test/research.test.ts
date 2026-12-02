import { beforeAll, describe, expect, test } from "bun:test";

import type { AdminMethod, AdminPublication, AdminResearchLine } from "@gmcan/contracts/admin";
import type { PublicResearch, PublicSoftware } from "@gmcan/contracts/public";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { storedPasswordHash } from "./fixtures.js";

const PASSWORD = "correct horse battery";
const ADMIN = "research.admin@example.test";
const RESEARCHER = "research.member@example.test";
const SEEDED_AT = "2026-01-01T00:00:00.000Z";

let admin = "";
let researcher = "";
let adminId = 0;
let groupId = 0;
let eventId = 0;

async function send(method: string, path: string, body?: unknown, cookie = admin) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function created(res: Response): Promise<number> {
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: number }).id;
}

async function read<T>(path: string, headers: Record<string, string> = { cookie: admin }): Promise<T> {
  const res = await app.request(path, { headers });
  expect(res.status).toBe(200);
  return (await res.json()) as T;
}

function createSoftware(es: string, en: string) {
  return send("POST", "/admin/group/software", {
    groupId,
    translations: { es: { name: es, description: es }, en: { name: en, description: en } },
    moreInfo: null,
  }).then(created);
}

function methodWrite(name: string, softwareIds: number[], glyph: string | null = null) {
  return {
    groupId,
    translations: {
      es: { name, summary: `${name} calcula`, description: `${name} fundamento` },
      en: { name, summary: `${name} computes`, description: `${name} basis` },
    },
    glyph,
    softwareIds,
  };
}

function createMethod(name: string, softwareIds: number[], glyph: string | null = null) {
  return send("POST", "/admin/methods", methodWrite(name, softwareIds, glyph)).then(created);
}

function createLine(name: string, methodIds: number[], topics: { es: string[]; en: string[] } = { es: [], en: [] }) {
  return send("POST", "/admin/research-lines", {
    groupId,
    translations: {
      es: { name, description: `${name} descripción`, systems: "Óxidos", thesisTopics: topics.es },
      en: { name, description: `${name} description`, systems: "Oxides", thesisTopics: topics.en },
    },
    glyph: null,
    methodIds,
  }).then(created);
}

function createPublication(title: string, researchLineIds: number[]) {
  return send("POST", "/admin/publications", {
    publishedAt: "2026-05-01",
    doi: null,
    url: null,
    subtype: { kindCode: "conference_paper", conferencePaper: { eventId } },
    translations: { es: { title, abstract: "Resumen" }, en: { title, abstract: "Abstract" } },
    authors: [{ kind: "external", externalName: "Ana Torres", authorOrder: 1 }],
    researchLineIds,
  }).then(created);
}

function createProject(code: string, researchLineId: number, endDate: string | null) {
  return send("POST", "/admin/projects", {
    code,
    fundedAmountMinor: 150000,
    statusCode: "active",
    startDate: "2026-03-01",
    endDate,
    researchLineId,
    currencyCode: "pen",
    fundingSourceCode: "vrip",
    memberIds: [adminId],
    translations: {
      es: { title: `Proyecto ${code}`, description: "Descripción" },
      en: { title: `Project ${code}`, description: "Description" },
    },
  }).then(created);
}

async function insertMember(dni: string, email: string, roleCode: "administrator" | "researcher") {
  const member = await db
    .insertInto("member")
    .values({
      dni,
      slug: `m-${dni}`,
      email,
      passwordHash: await storedPasswordHash(PASSWORD),
      firstName: "Research",
      lastName: roleCode,
      maternalName: null,
      birthDate: null,
      isActive: 1,
      roleCode,
      memberTypeCode: "researcher",
      prefixCode: null,
      genderCode: null,
      createdAt: SEEDED_AT,
      updatedAt: SEEDED_AT,
    })
    .executeTakeFirstOrThrow();
  return Number(member.insertId);
}

async function login(email: string) {
  const res = await app.request("/admin/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  expect(res.status).toBe(200);
  return res.headers.get("set-cookie")!.split(";")[0]!;
}

beforeAll(async () => {
  adminId = await insertMember("40000301", ADMIN, "administrator");
  await insertMember("40000302", RESEARCHER, "researcher");
  const group = await db
    .insertInto("research_group")
    .values({
      slug: "research-test",
      shortName: "RT",
      fullName: "Research Test",
      address: "Av. Universitaria 1801",
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      createdAt: SEEDED_AT,
      updatedAt: SEEDED_AT,
    })
    .executeTakeFirstOrThrow();
  groupId = Number(group.insertId);
  const event = await db.insertInto("event").defaultValues().executeTakeFirstOrThrow();
  eventId = Number(event.insertId);

  admin = await login(ADMIN);
  researcher = await login(RESEARCHER);
});

describe("research", () => {
  test("links lines, methods, software, publications and ongoing projects", async () => {
    const vasp = await createSoftware("VASP", "VASP");
    const dft = await createMethod("DFT", [vasp]);
    const monteCarlo = await createMethod("Monte Carlo", []);
    const line = await createLine("Magnetismo", [monteCarlo, dft]);
    const unlinked = await createLine("Sin vínculos", []);
    const paper = await createPublication("Espinelas", [line]);
    await createPublication("Sin línea", []);
    await createProject("PRJ-RES-1", line, null);
    await createProject("PRJ-RES-2", line, "2026-06-01");

    const research = await read<PublicResearch>("/api/research", { "accept-language": "en" });

    expect(research.lines.find((entry) => entry.id === line)).toEqual({
      id: line,
      name: "Magnetismo",
      description: "Magnetismo description",
      systems: "Oxides",
      thesisTopics: [],
      asset: null,
      glyph: null,
      methods: [
        { id: dft, name: "DFT" },
        { id: monteCarlo, name: "Monte Carlo" },
      ],
      publications: [expect.objectContaining({ id: paper, title: "Espinelas", kindCode: "conference_paper" })],
      ongoingProjects: [{ code: "PRJ-RES-1", title: "Project PRJ-RES-1" }],
    });
    expect(research.lines.find((entry) => entry.id === unlinked)).toMatchObject({
      methods: [],
      publications: [],
      ongoingProjects: [],
    });
    expect(research.methods.find((entry) => entry.id === dft)).toEqual({
      id: dft,
      name: "DFT",
      summary: "DFT computes",
      description: "DFT basis",
      asset: null,
      glyph: null,
      lines: [{ id: line, name: "Magnetismo" }],
      software: [{ id: vasp, name: "VASP" }],
    });
  });

  test("lists each line's open thesis topics in the reader's language, in order", async () => {
    const line = await createLine("Grafeno", [], {
      es: ["Nanoporos en grafeno", "Transporte de agua"],
      en: ["Nanopores in graphene", "Water transport"],
    });

    const es = await read<PublicResearch>("/api/research", { "accept-language": "es" });
    const en = await read<PublicResearch>("/api/research", { "accept-language": "en" });

    expect(es.lines.find((entry) => entry.id === line)?.thesisTopics).toEqual([
      "Nanoporos en grafeno",
      "Transporte de agua",
    ]);
    expect(en.lines.find((entry) => entry.id === line)?.thesisTopics).toEqual([
      "Nanopores in graphene",
      "Water transport",
    ]);
    expect((await read<AdminResearchLine>(`/admin/research-lines/${line}`)).translations.en?.thesisTopics).toEqual([
      "Nanopores in graphene",
      "Water transport",
    ]);
  });

  test("refuses a blank thesis topic", async () => {
    const res = await send("POST", "/admin/research-lines", {
      groupId,
      translations: {
        es: { name: "Vacío", description: "Uno", systems: "Óxidos", thesisTopics: ["  "] },
        en: { name: "Empty", description: "One", systems: "Oxides", thesisTopics: [] },
      },
      glyph: null,
      methodIds: [],
    });

    expect(res.status).toBe(400);
  });

  test("draws the figure a method names, and refuses one meant for a line", async () => {
    const method = await createMethod("Monte Carlo cinético", [], "monte-carlo");

    const research = await read<PublicResearch>("/api/research", { "accept-language": "es" });
    expect(research.methods.find((entry) => entry.id === method)?.glyph).toBe("monte-carlo");
    expect((await read<AdminMethod>(`/admin/methods/${method}`)).glyph).toBe("monte-carlo");

    expect((await send("POST", "/admin/methods", methodWrite("Hexágonos", [], "hexagonal"))).status).toBe(400);
  });

  test("names the methods that run on each program", async () => {
    const lammps = await createSoftware("LAMMPS", "LAMMPS");
    const unused = await createSoftware("OVITO", "OVITO");
    const md = await createMethod("Dinámica molecular clásica", [lammps]);
    const anneal = await createMethod("Recocido simulado", [lammps]);

    const software = await read<PublicSoftware[]>(`/api/group/${groupId}/software`, { "accept-language": "es" });

    expect(software.find((program) => program.id === lammps)?.methods).toEqual([
      { id: md, name: "Dinámica molecular clásica" },
      { id: anneal, name: "Recocido simulado" },
    ]);
    expect(software.find((program) => program.id === unused)?.methods).toEqual([]);
  });

  test("admin reads back and replaces the links", async () => {
    const tool = await createSoftware("Quantum ESPRESSO", "Quantum ESPRESSO");
    const method = await createMethod("Dinámica molecular", [tool]);
    const line = await createLine("Superficies", [method]);
    const publication = await createPublication("Adsorción", [line]);

    expect((await read<AdminMethod>(`/admin/methods/${method}`)).softwareIds).toEqual([tool]);
    expect((await read<AdminResearchLine>(`/admin/research-lines/${line}`)).methodIds).toEqual([method]);
    expect((await read<AdminPublication>(`/admin/publications/${publication}`)).researchLineIds).toEqual([line]);

    const cleared = await send("PUT", `/admin/research-lines/${line}`, {
      translations: {
        es: { name: "Superficies", description: "Uno", systems: "Metales", thesisTopics: [] },
        en: { name: "Surfaces", description: "One", systems: "Metals", thesisTopics: [] },
      },
      glyph: null,
      methodIds: [],
    });
    expect(cleared.status).toBe(200);
    expect((await read<AdminResearchLine>(`/admin/research-lines/${line}`)).methodIds).toEqual([]);

    expect((await send("DELETE", `/admin/research-lines/${line}`)).status).toBeLessThan(300);
    expect((await read<AdminPublication>(`/admin/publications/${publication}`)).researchLineIds).toEqual([]);
  });

  test("a researcher reads the lines to tag a publication but cannot edit them", async () => {
    const line = await createLine("Catálisis", []);

    expect(
      (await read<AdminResearchLine[]>("/admin/research-lines", { cookie: researcher })).map((row) => row.id),
    ).toContain(line);
    expect((await send("DELETE", `/admin/research-lines/${line}`, undefined, researcher)).status).toBe(403);
  });
});
