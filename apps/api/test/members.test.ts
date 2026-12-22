import { beforeAll, describe, expect, test } from "bun:test";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { seedMember, signIn } from "./factories.js";

const PASSWORD = "correct horse battery";
const ADMIN = "members.admin@example.test";
const RESEARCHER = "members.researcher@example.test";
const OTHER = "members.other@example.test";
const CREATED = "members.created@example.test";

let admin = "";
let researcher = "";
let adminId = 0;
let researcherId = 0;
let otherId = 0;

async function insertMember(email: string, roleCode: "administrator" | "researcher") {
  const id = await seedMember({ email, password: PASSWORD, roleCode });
  await db
    .insertInto("member_translation")
    .values([
      { memberId: id, locale: "es", bio: "Investigador." },
      { memberId: id, locale: "en", bio: "Researcher." },
    ])
    .execute();
  return id;
}

function send(method: string, path: string, body?: unknown, cookie?: string) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function inUse(id: number): Promise<boolean> {
  const res = await send("GET", `/admin/members/${id}`, undefined, admin);
  return ((await res.json()) as { inUse: boolean }).inUse;
}

const profile = {
  email: RESEARCHER,
  firstName: "Ana María",
  lastName: "Quispe",
  maternalName: "Mamani",
  birthDate: "1990-04-12",
  prefixCode: "dra",
  genderCode: "female",
  translations: { es: { bio: "Investigadora en visión." }, en: { bio: "Vision researcher." } },
} as const;

beforeAll(async () => {
  adminId = await insertMember(ADMIN, "administrator");
  researcherId = await insertMember(RESEARCHER, "researcher");
  otherId = await insertMember(OTHER, "researcher");
  admin = await signIn(ADMIN, PASSWORD);
  researcher = await signIn(RESEARCHER, PASSWORD);
});

describe("admin member writes", () => {
  const member = {
    email: CREATED,
    firstName: "Luis",
    lastName: "Rojas",
    maternalName: null,
    birthDate: null,
    prefixCode: null,
    genderCode: "male",
    isActive: 1,
    roleCode: "researcher",
    memberTypeCode: "phd_student",
    translations: { es: { bio: "Doctorando." }, en: { bio: "PhD student." } },
  } as const;

  test("a created member reads back with every locale's bio", async () => {
    const created = await send("POST", "/admin/members", { ...member, dni: "41000004", password: PASSWORD }, admin);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };

    expect(await (await send("GET", `/admin/members/${id}`, undefined, admin)).json()).toMatchObject({
      id,
      dni: "41000004",
      ...member,
      photoUrl: null,
    });

    const update = {
      ...member,
      isActive: 0,
      translations: { es: { bio: "Doctorado." }, en: { bio: "Doctoral student." } },
    };
    expect((await send("PUT", `/admin/members/${id}`, update, admin)).status).toBe(200);
    expect(await (await send("GET", `/admin/members/${id}`, undefined, admin)).json()).toMatchObject(update);
  });

  test("a write missing a locale is refused", async () => {
    const res = await send(
      "PUT",
      `/admin/members/${otherId}`,
      { ...member, translations: { es: { bio: "Doctorando." } } },
      admin,
    );
    expect(res.status).toBe(400);
  });

  test("an administrator cannot delete their own account", async () => {
    expect((await send("DELETE", `/admin/members/${adminId}`, undefined, admin)).status).toBe(403);
    expect((await send("GET", `/admin/members/${adminId}`, undefined, admin)).status).toBe(200);
  });

  test("an update of an unknown member is not found", async () => {
    expect((await send("PUT", "/admin/members/999999", member, admin)).status).toBe(404);
  });

  test("a member on a byline cannot be deleted, and one on none can", async () => {
    const { id: publicationId } = await db
      .insertInto("publication")
      .values({
        kindCode: "journal_article",
        publishedAt: "2026-01-01",
        createdAt: "2026-01-01",
        updatedAt: "2026-01-01",
      })
      .returning("id")
      .executeTakeFirstOrThrow();
    await db.insertInto("publication_author").values({ publicationId, authorOrder: 1, memberId: otherId }).execute();

    expect(await inUse(otherId)).toBe(true);
    const refused = await send("DELETE", `/admin/members/${otherId}`, undefined, admin);
    expect(refused.status).toBe(409);
    expect(
      await db.selectFrom("publication_author").select("memberId").where("publicationId", "=", publicationId).execute(),
    ).toEqual([{ memberId: otherId }]);

    await db.deleteFrom("publication").where("id", "=", publicationId).execute();
    expect(await inUse(otherId)).toBe(false);
    expect((await send("DELETE", `/admin/members/${otherId}`, undefined, admin)).status).toBe(200);
    otherId = await insertMember(OTHER, "researcher");
  });

  test("a member of a project cannot be deleted", async () => {
    const stamps = { createdAt: "2026-01-01", updatedAt: "2026-01-01" };
    const group = await db
      .insertInto("research_group")
      .values({
        slug: "member-delete",
        shortName: "GMCAN",
        fullName: "GMCAN",
        address: "Av. Universitaria 1801",
        email: "gmcan@example.test",
        phone: "+51 1 626 2000",
        ...stamps,
      })
      .returning("id")
      .executeTakeFirstOrThrow();
    const line = await db
      .insertInto("research_line")
      .values({ groupId: group.id, ...stamps })
      .returning("id")
      .executeTakeFirstOrThrow();
    const { id: projectId } = await db
      .insertInto("project")
      .values({
        code: "MEMBER-DELETE",
        fundedAmountMinor: 0,
        statusCode: "active",
        startDate: "2026-01-01",
        researchLineId: line.id,
        currencyCode: "pen",
        fundingSourceCode: "vrip",
        ...stamps,
      })
      .returning("id")
      .executeTakeFirstOrThrow();
    await db
      .insertInto("project_member")
      .values({ projectId, memberId: otherId, ...stamps })
      .execute();

    expect(await inUse(otherId)).toBe(true);
    expect((await send("DELETE", `/admin/members/${otherId}`, undefined, admin)).status).toBe(409);
    expect(
      await db.selectFrom("project_member").select("memberId").where("projectId", "=", projectId).execute(),
    ).toEqual([{ memberId: otherId }]);

    await db.deleteFrom("project").where("id", "=", projectId).execute();
  });

  test("a researcher cannot write another member", async () => {
    expect((await send("PUT", `/admin/members/${otherId}`, member, researcher)).status).toBe(403);
    expect((await send("GET", `/admin/members/${otherId}`, undefined, researcher)).status).toBe(403);
  });
});

describe("own profile", () => {
  test("a researcher updates their own profile in every locale", async () => {
    expect((await send("PUT", "/admin/account/profile", profile, researcher)).status).toBe(200);

    expect(await (await send("GET", "/admin/account/profile", undefined, researcher)).json()).toMatchObject({
      id: researcherId,
      ...profile,
      roleCode: "researcher",
      isActive: 1,
    });
  });

  test("a profile write cannot change the role or the active flag", async () => {
    const escalation = { ...profile, roleCode: "administrator", isActive: 0, memberTypeCode: "collaborator" };
    expect((await send("PUT", "/admin/account/profile", escalation, researcher)).status).toBe(200);

    const row = await db
      .selectFrom("member")
      .select(["roleCode", "isActive", "memberTypeCode"])
      .where("id", "=", researcherId)
      .executeTakeFirstOrThrow();
    expect(row).toEqual({ roleCode: "researcher", isActive: 1, memberTypeCode: "researcher" });
  });

  test("a researcher uploads their own photo", async () => {
    const before = (await (await send("GET", "/admin/account/profile", undefined, researcher)).json()) as {
      photoUrl: string | null;
    };
    expect(before.photoUrl).toBeNull();
    const form = new FormData();
    form.set("file", new File([new Uint8Array([1, 2, 3])], "photo.png", { type: "image/png" }));

    const put = await app.request("/admin/account/profile/photo", {
      method: "PUT",
      headers: { cookie: researcher },
      body: form,
    });
    expect(put.status).toBe(200);

    const after = (await (await send("GET", "/admin/account/profile", undefined, researcher)).json()) as {
      photoUrl: string;
    };
    expect(after.photoUrl).toContain("/api/assets/");
    const owner = await db
      .selectFrom("member")
      .innerJoin("asset", "asset.id", "member.photoAssetId")
      .select("asset.deletedAt")
      .where("member.id", "=", researcherId)
      .executeTakeFirst();
    expect(owner).toEqual({ deletedAt: null });
  });

  test("a researcher reads their own publishability but not another member's", async () => {
    const own = await send("GET", "/admin/account/profile/publishability", undefined, researcher);
    expect(own.status).toBe(200);
    expect(await own.json()).toMatchObject({ publishable: expect.any(Boolean) });

    expect((await send("GET", `/admin/members/${otherId}/publishability`, undefined, researcher)).status).toBe(403);
  });

  test("an active member is public and the administrator never is", async () => {
    const other = await send("GET", `/admin/members/${otherId}/publishability`, undefined, admin);
    expect(await other.json()).toEqual({ publishable: true, missing: [] });

    const own = await send("GET", "/admin/account/profile/publishability", undefined, admin);
    expect(await own.json()).toEqual({ publishable: false, missing: ["roleCode"] });

    const listed = (await (await send("GET", "/api/members")).json()) as Array<{ id: number; bio: string }>;
    expect(listed.find((member) => member.id === otherId)).toMatchObject({ bio: "Investigador." });
    expect(listed.map((member) => member.id)).not.toContain(adminId);
  });

  test("a signed-out request cannot read or write a profile", async () => {
    expect((await send("GET", "/admin/account/profile")).status).toBe(401);
    expect((await send("PUT", "/admin/account/profile", profile)).status).toBe(401);
  });
});
