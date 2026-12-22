import type { NewsWrite } from "@gmcan/contracts/admin";
import { translationsBy } from "@gmcan/contracts/locale";
import type { Insertable } from "kysely";

import { app } from "../app.js";
import { db } from "../db/client.js";
import type { AssetTable, MemberTable, ProjectTable } from "../db/schema.js";
import { hashPassword } from "../lib/password.js";
import { createNews } from "../services/news/commands.js";

const STAMP = "2026-01-01";

// The production cost spends ~150ms per hash and per login. Verifying reads the cost from the hash,
// so a cheap fixture hash keeps login on the real code path.
const FIXTURE_COST = { N: 2 ** 10, r: 8, p: 1 };
const hashes = new Map<string, Promise<string>>();

function storedPasswordHash(password: string): Promise<string> {
  let hash = hashes.get(password);
  if (!hash) {
    hash = hashPassword(password, FIXTURE_COST);
    hashes.set(password, hash);
  }
  return hash;
}

let serial = 0;

/** The stored form of a `translations` column that holds the same text in every locale. */
function inEveryLocale(text: object): string {
  return JSON.stringify(translationsBy(() => text));
}

type MemberValues = Partial<Insertable<MemberTable>> & { password?: string };

/** Inserts a member and returns its id. A `password` is stored hashed so the member can sign in. */
export async function seedMember({ password, ...values }: MemberValues = {}): Promise<number> {
  const dni = values.dni ?? String(90000000 + ++serial);
  const row = await db
    .insertInto("member")
    .values({
      dni,
      slug: `m-${dni}`,
      email: `${dni}@example.test`,
      passwordHash: password ? await storedPasswordHash(password) : "x",
      firstName: "Test",
      lastName: "Member",
      maternalName: null,
      birthDate: null,
      isActive: 1,
      roleCode: "researcher",
      memberTypeCode: "researcher",
      prefixCode: null,
      genderCode: null,
      translations: inEveryLocale({ bio: "Bio" }),
      createdAt: STAMP,
      updatedAt: STAMP,
      ...values,
    })
    .executeTakeFirstOrThrow();
  return Number(row.insertId);
}

/** Signs in through the API and returns the session cookie. */
export async function signIn(email: string, password: string): Promise<string> {
  const res = await app.request("/admin/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (res.status !== 200) throw new Error(`sign-in as ${email} returned ${res.status}`);
  return res.headers.get("set-cookie")!.split(";")[0]!;
}

/** Creates a published news item through the news service and returns its id. */
export function seedNews(values: Partial<NewsWrite> & Pick<NewsWrite, "authorId">): Promise<number> {
  const text = { title: "Noticia", summary: "Resumen", body: "<p>Cuerpo</p>" };
  return createNews({
    statusCode: "published",
    newsKindCode: "general",
    translations: { es: text, en: text },
    ...values,
  });
}

/** Inserts a research group and returns its id. */
export async function seedGroup(slug: string): Promise<number> {
  const { id } = await db
    .insertInto("research_group")
    .values({
      slug,
      shortName: slug,
      fullName: slug,
      address: "Av. Universitaria 1801",
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      translations: inEveryLocale({ summary: "s", facilities: "f", publicationsSection: "p", projectsSection: "p" }),
      createdAt: STAMP,
      updatedAt: STAMP,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return id;
}

/** Inserts an active project, with a group and research line of its own, and returns its id. */
export async function seedProject(values: Partial<Insertable<ProjectTable>> & { code: string }): Promise<number> {
  const line = await db
    .insertInto("research_line")
    .values({
      groupId: await seedGroup(values.code),
      translations: inEveryLocale({ name: "Line", description: "d", systems: "s", thesisTopics: [] }),
      createdAt: STAMP,
      updatedAt: STAMP,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  const { id } = await db
    .insertInto("project")
    .values({
      fundedAmountMinor: 0,
      statusCode: "active",
      startDate: STAMP,
      researchLineId: line.id,
      currencyCode: "pen",
      fundingSourceCode: "vrip",
      translations: inEveryLocale({ title: values.code, description: "d" }),
      createdAt: STAMP,
      updatedAt: STAMP,
      ...values,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return id;
}

/** Inserts a journal article titled "Artículo", with a journal of its own and no authors, and returns its id. */
export async function seedArticle(): Promise<number> {
  const journal = await db
    .insertInto("journal")
    .values({ name: `Revista ${++serial}` })
    .returning("id")
    .executeTakeFirstOrThrow();
  const { id } = await db
    .insertInto("publication")
    .values({
      kindCode: "journal_article",
      journalId: journal.id,
      issue: 3,
      publishedAt: "2026-02-01",
      translations: inEveryLocale({ title: "Artículo", abstract: "resumen" }),
      createdAt: STAMP,
      updatedAt: STAMP,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return id;
}

/** Inserts an asset row and returns its id. The bucket holds no object for it until a test puts one. */
export async function seedAsset(values: Partial<Insertable<AssetTable>> = {}): Promise<number> {
  const row = await db
    .insertInto("asset")
    .values({
      storageKey: `test/${++serial}.png`,
      mimeDetected: "image/png",
      ext: "png",
      sizeBytes: 1,
      sha256: "0",
      createdAt: STAMP,
      deletedAt: null,
      ...values,
    })
    .executeTakeFirstOrThrow();
  return Number(row.insertId);
}
