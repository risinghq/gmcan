import { beforeEach, describe, expect, test } from "bun:test";

import { GlobalSearchResultsSchema, HOME_PUBLICATIONS, PublicHomeSchema, SitemapSchema } from "@gmcan/contracts/public";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { createNews } from "../services/news/commands.js";
import { seedMember } from "./factories.js";

const DNI = "20000001";
const EMAIL = "ana.torres@example.test";
const BIRTH_DATE = "1990-04-05";
const PASSWORD = "correct horse battery";

let memberId = 0;
const newsIds = { published: 0, draft: 0, archived: 0 };

async function insertMember(values: { dni: string; email: string; isActive: number }) {
  const id = await seedMember({
    ...values,
    slug: `ana-torres-${values.dni.slice(-1)}`,
    password: PASSWORD,
    firstName: "Ana",
    lastName: "Torres",
    birthDate: BIRTH_DATE,
    genderCode: "female",
  });
  await db
    .insertInto("member_translation")
    .values([
      { memberId: id, locale: "es", bio: "Investigadora" },
      { memberId: id, locale: "en", bio: "Researcher" },
    ])
    .execute();
  return id;
}

/** A journal article titled "Artículo" in Spanish, authored by the seeded member. */
async function insertArticle() {
  const { insertId } = await db
    .insertInto("publication")
    .values({
      kindCode: "journal_article",
      doi: null,
      publishedAt: "2026-02-01",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    })
    .executeTakeFirstOrThrow();
  const publicationId = Number(insertId);
  await db
    .insertInto("publication_translation")
    .values([
      { publicationId, locale: "es", title: "Artículo", abstract: "resumen" },
      { publicationId, locale: "en", title: "Paper", abstract: "abstract" },
    ])
    .execute();
  const journal = await db
    .insertInto("journal")
    .values({ name: `Revista ${publicationId}` })
    .returning("id")
    .executeTakeFirstOrThrow();
  await db.insertInto("journal_article").values({ publicationId, journalId: journal.id, issue: 3 }).execute();
  await db
    .insertInto("publication_author")
    .values({ publicationId, authorOrder: 1, memberId, externalName: null })
    .execute();
}

function newsInput(statusCode: "published" | "draft" | "archived", title: string) {
  return {
    statusCode,
    publishedAt: "2026-03-01",
    authorId: memberId,
    newsKindCode: "general" as const,
    translations: {
      es: { title, summary: "resumen", body: "cuerpo" },
      en: { title, summary: "summary", body: "body" },
    },
  };
}

beforeEach(async () => {
  await db.deleteFrom("session").execute();
  await db.deleteFrom("publication").execute();
  await db.deleteFrom("news").execute();
  await db.deleteFrom("member").execute();

  memberId = await insertMember({ dni: DNI, email: EMAIL, isActive: 1 });
  newsIds.published = await createNews(newsInput("published", "Noticia publica"));
  newsIds.draft = await createNews(newsInput("draft", "Noticia borrador"));
  newsIds.archived = await createNews(newsInput("archived", "Noticia archivada"));
});

async function getJson(path: string) {
  const res = await app.request(path);
  return { status: res.status, text: await res.clone().text(), body: (await res.json()) as any };
}

describe("public news", () => {
  test("the list returns only published items, whatever status is asked for", async () => {
    const responses = await Promise.all(
      ["?statusCode=draft", "?statusCode=archived", "?statusCode=published", ""].map((query) =>
        getJson(`/api/news${query}`),
      ),
    );
    for (const { body } of responses) {
      expect(body.items.map((item: { id: number }) => item.id)).toEqual([newsIds.published]);
      expect(body.total).toBe(1);
    }
  });

  test("the detail of an unpublished item is not found", async () => {
    expect((await getJson("/api/news/noticia-publica")).status).toBe(200);
    expect((await getJson("/api/news/noticia-borrador")).status).toBe(404);
    expect((await getJson("/api/news/noticia-archivada")).status).toBe(404);
  });

  test("an item is addressed by the slug of its Spanish title, made distinct from earlier ones", async () => {
    const twin = await createNews(newsInput("published", "Noticia pública"));

    const { status, body } = await getJson("/api/news/noticia-publica-2");
    expect(status).toBe(200);
    expect(body).toMatchObject({ id: twin, slug: "noticia-publica-2", authorSlug: `ana-torres-1` });
    expect((await getJson(`/api/news/${newsIds.published}`)).status).toBe(404);
    expect((await getJson("/api/news/Noticia_Publica")).status).toBe(400);
  });

  test("global search does not find unpublished items", async () => {
    const { body } = await getJson("/api/search?q=Noticia&types=news");
    expect(body.news.map((item: { id: number }) => item.id)).toEqual([newsIds.published]);
  });
});

describe("sitemap", () => {
  test("lists published news, and current and former members", async () => {
    await insertMember({ dni: "20000002", email: "rosa@example.test", isActive: 1 });
    await insertMember({ dni: "20000003", email: "luis@example.test", isActive: 0 });

    const { status, body } = await getJson("/api/sitemap");

    expect(status).toBe(200);
    expect(SitemapSchema.parse(body)).toEqual({
      news: [{ slug: "noticia-publica", updatedAt: expect.any(String) }],
      members: [
        { slug: "ana-torres-1", updatedAt: "2026-01-01" },
        { slug: "ana-torres-2", updatedAt: "2026-01-01" },
        { slug: "ana-torres-3", updatedAt: "2026-01-01" },
      ],
    });
  });
});

async function insertProject(code: string, endDate: string | null) {
  const group = await db
    .insertInto("research_group")
    .values({
      slug: code,
      shortName: code,
      fullName: code,
      address: "Av. Universitaria 1801",
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    })
    .executeTakeFirstOrThrow();
  const line = await db
    .insertInto("research_line")
    .values({ groupId: Number(group.insertId), createdAt: "2026-01-01", updatedAt: "2026-01-01" })
    .executeTakeFirstOrThrow();
  const project = await db
    .insertInto("project")
    .values({
      code,
      fundedAmountMinor: 0,
      statusCode: "active",
      startDate: "2099-01-01",
      endDate,
      researchLineId: Number(line.insertId),
      currencyCode: "pen",
      fundingSourceCode: "vrip",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    })
    .executeTakeFirstOrThrow();
  const projectId = Number(project.insertId);
  await db
    .insertInto("project_translation")
    .values([
      { projectId, locale: "es", title: code, description: "descripcion" },
      { projectId, locale: "en", title: code, description: "description" },
    ])
    .execute();
  return projectId;
}

describe("public home", () => {
  test("carries counts, recent published items and ongoing projects only", async () => {
    await insertMember({ dni: "20000003", email: "luis@example.test", isActive: 0 });
    await Promise.all(Array.from({ length: HOME_PUBLICATIONS + 1 }, insertArticle));
    const ongoing = await insertProject("HOME-ONGOING", null);
    const ended = await insertProject("HOME-ENDED", "2099-06-01");

    const { status, body } = await getJson("/api/home");
    expect(status).toBe(200);
    const home = PublicHomeSchema.parse(body);

    expect(home.memberCount).toBe(1);
    expect(home.publicationCounts).toEqual({ journal_article: HOME_PUBLICATIONS + 1, conference_paper: 0, thesis: 0 });
    expect(home.publications).toHaveLength(HOME_PUBLICATIONS);
    expect(home.publications[0]!.authors).toMatchObject([{ kind: "registered", memberId }]);
    expect(home.news.map((item) => item.id)).toEqual([newsIds.published]);
    expect(home.newsCount).toBe(1);
    const projectIds = home.ongoingProjects.map((project) => project.id);
    expect(projectIds).toContain(ongoing);
    expect(projectIds).not.toContain(ended);
  });
});

describe("global search", () => {
  test("the results match the public search contract", async () => {
    await insertArticle();
    const { status, body } = await getJson("/api/search?q=a");
    expect(status).toBe(200);
    expect(body).toEqual({ publications: [], members: [], news: [], projects: [] });

    const results = GlobalSearchResultsSchema.parse((await getJson("/api/search?q=Art")).body);
    expect(results.publications.map((p) => p.subtype)).toEqual([
      { kindCode: "journal_article", journalArticle: { journalId: expect.any(Number), issue: 3 } },
    ]);
    expect(GlobalSearchResultsSchema.parse((await getJson("/api/search?q=Torres")).body).members).toHaveLength(1);
  });

  test("finds finished projects by member and publications by author, without accents", async () => {
    await insertArticle();
    const ended = await insertProject("SEARCH-ENDED", "2099-06-01");
    await db
      .insertInto("project_member")
      .values({ projectId: ended, memberId, createdAt: "2026-01-01", updatedAt: "2026-01-01" })
      .execute();

    const { body } = await getJson(`/api/search?q=${encodeURIComponent("tórres ana")}`);
    const results = GlobalSearchResultsSchema.parse(body);
    expect(results.projects.map((project) => project.id)).toEqual([ended]);
    expect(results.publications).toHaveLength(1);
    expect(results.members).toHaveLength(1);
  });
});

describe("public members", () => {
  const personal = [DNI, EMAIL, BIRTH_DATE];

  test("the profile carries the member's publications with subtype and authors", async () => {
    await insertArticle();

    const profile = await getJson(`/api/members/ana-torres-1`);
    expect(profile.status).toBe(200);
    expect(profile.body.publications).toHaveLength(1);
    const publication = profile.body.publications[0];
    expect(publication.title).toBe("Artículo");
    expect(publication.subtype).toEqual({
      kindCode: "journal_article",
      journalArticle: { journalId: expect.any(Number), issue: 3 },
    });
    expect(publication.authors.map((a: { memberId?: number }) => a.memberId)).toEqual([memberId]);
  });

  test("the list and the profile carry no personal data", async () => {
    const list = await getJson("/api/members");
    expect(list.body.map((m: { id: number }) => m.id)).toEqual([memberId]);
    const profile = await getJson(`/api/members/ana-torres-1`);
    expect(profile.status).toBe(200);
    expect(profile.body.member.firstName).toBe("Ana");

    for (const { text, body } of [list, profile]) {
      for (const value of personal) expect(text).not.toContain(value);
      const member = Array.isArray(body) ? body[0] : body.member;
      for (const key of ["dni", "email", "birthDate", "genderCode"]) expect(member).not.toHaveProperty(key);
    }
  });

  test("global search returns no personal data and does not match on email", async () => {
    const byName = await getJson("/api/search?q=Torres&types=members");
    expect(byName.body.members.map((m: { id: number }) => m.id)).toEqual([memberId]);
    for (const value of personal) expect(byName.text).not.toContain(value);

    const byEmail = await getJson("/api/search?q=ana.torres&types=members");
    expect(byEmail.body.members).toEqual([]);
  });
});

function login(email: string, password: string) {
  return app.request("/admin/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

describe("login", () => {
  test("an active member signs in", async () => {
    const res = await login(EMAIL, PASSWORD);
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toContain("sid=");
  });

  test("an inactive member with the right password does not sign in", async () => {
    await insertMember({ dni: "20000002", email: "gone@example.test", isActive: 0 });
    const res = await login("gone@example.test", PASSWORD);
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(await db.selectFrom("session").selectAll().execute()).toEqual([]);
  });

  test("a session opened before deactivation stops working", async () => {
    const res = await login(EMAIL, PASSWORD);
    const cookie = res.headers.get("set-cookie")!.split(";")[0];
    const before = await app.request("/admin/account/me", { headers: { cookie } });
    expect(before.status).toBe(200);

    await db.updateTable("member").set({ isActive: 0 }).where("id", "=", memberId).execute();
    const after = await app.request("/admin/account/me", { headers: { cookie } });
    expect(after.status).toBe(401);
    expect(await db.selectFrom("session").selectAll().execute()).toEqual([]);

    await db.updateTable("member").set({ isActive: 1 }).where("id", "=", memberId).execute();
    const reactivated = await app.request("/admin/account/me", { headers: { cookie } });
    expect(reactivated.status).toBe(401);
  });
});

async function adminCookie() {
  await db.updateTable("member").set({ roleCode: "administrator" }).where("id", "=", memberId).execute();
  const res = await login(EMAIL, PASSWORD);
  return res.headers.get("set-cookie")!.split(";")[0];
}

function sendMember(method: string, path: string, cookie: string, body: object) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(body),
  });
}

function newMember(isActive: number) {
  return {
    dni: "20000009",
    email: "new@example.test",
    password: "another long password",
    firstName: "Nuevo",
    lastName: "Miembro",
    isActive,
    roleCode: "researcher",
    memberTypeCode: "researcher",
    maternalName: null,
    birthDate: null,
    prefixCode: null,
    genderCode: null,
    translations: { es: { bio: "Investigador." }, en: { bio: "Researcher." } },
  };
}

describe("member status", () => {
  test("creating a member with a status other than 0 or 1 is a validation error", async () => {
    const cookie = await adminCookie();
    const rejected = await Promise.all(
      [2, 3, -1].map((isActive) => sendMember("POST", "/admin/members", cookie, newMember(isActive))),
    );
    expect(rejected.map((res) => res.status)).toEqual([400, 400, 400]);

    const created = await sendMember("POST", "/admin/members", cookie, newMember(0));
    expect(created.status).toBe(201);
  });

  test("updating a member to a status other than 0 or 1 is a validation error", async () => {
    const cookie = await adminCookie();
    const { dni: _dni, password: _password, ...fields } = newMember(3);
    const res = await sendMember("PUT", `/admin/members/${memberId}`, cookie, fields);
    expect(res.status).toBe(400);
  });
});
