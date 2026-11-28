import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { db } from "../db/client.js";

const STAMP = { createdAt: "2026-01-01", updatedAt: "2026-01-01" };

let groupId = 0;
let publicationId = 0;

beforeAll(async () => {
  const group = await db
    .insertInto("research_group")
    .values({
      slug: "required-text",
      shortName: "RT",
      fullName: "Required Text",
      address: "Av. Universitaria 1801",
      email: "gmcan@example.test",
      phone: "+51 1 626 2000",
      ...STAMP,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  groupId = group.id;

  const publication = await db
    .insertInto("publication")
    .values({ kindCode: "journal_article", publishedAt: "2026-01-01", ...STAMP })
    .returning("id")
    .executeTakeFirstOrThrow();
  publicationId = publication.id;
});

afterAll(async () => {
  await db.deleteFrom("publication").where("id", "=", publicationId).execute();
  await db.deleteFrom("research_group").where("id", "=", groupId).execute();
});

function equipment(fields: { cpu?: string; gpu?: string | null }) {
  return db
    .insertInto("equipment")
    .values({ groupId, name: "Node", cpu: "64 cores", gpu: null, ram: "256 GB", storage: "4 TB", ...fields, ...STAMP })
    .execute();
}

function abstract(text: string | null) {
  return db
    .insertInto("publication_translation")
    .values({ publicationId, locale: "es", title: "Artículo", abstract: text as string })
    .execute();
}

function member(maternalName: string | null) {
  return db
    .insertInto("member")
    .values({
      dni: "70000001",
      email: "blank.name@example.test",
      passwordHash: "x",
      firstName: "Ana",
      lastName: "Torres",
      maternalName,
      birthDate: null,
      isActive: 1,
      roleCode: "researcher",
      memberTypeCode: "researcher",
      prefixCode: null,
      genderCode: null,
      slug: "ana-torres-blank",
      ...STAMP,
    })
    .execute();
}

function setPublication(values: { doi?: string | null; publishedAt?: string }) {
  return db.updateTable("publication").set(values).where("id", "=", publicationId).execute();
}

function software(moreInfo: string | null) {
  return db
    .insertInto("software")
    .values({ groupId, moreInfo, ...STAMP })
    .execute();
}

async function refusedAll(writes: Promise<unknown>[]) {
  const outcomes = await Promise.allSettled(writes);
  for (const outcome of outcomes) {
    expect(outcome.status).toBe("rejected");
    if (outcome.status === "rejected") expect(String(outcome.reason)).toMatch(/CHECK constraint failed/);
  }
}

describe("the database refuses missing displayed text", () => {
  test("a blank or missing abstract", async () => {
    await expect(abstract("   ")).rejects.toThrow(/CHECK constraint failed/);
    await expect(abstract(null)).rejects.toThrow(/NOT NULL constraint failed/);
  });

  test("a blank equipment spec, while an absent gpu is allowed", async () => {
    await expect(equipment({ cpu: " " })).rejects.toThrow(/CHECK constraint failed/);
    await expect(equipment({ gpu: "" })).rejects.toThrow(/CHECK constraint failed/);
    await equipment({ gpu: null });
  });

  test("a blank optional name, which is null when absent", async () => {
    await expect(member("")).rejects.toThrow(/CHECK constraint failed/);
    await member(null);
    await db.deleteFrom("member").where("dni", "=", "70000001").execute();
  });

  test("an article without a journal", async () => {
    const insert = db
      .insertInto("journal_article")
      .values({ publicationId, journalId: null as unknown as number, issue: 1 })
      .execute();
    await expect(insert).rejects.toThrow(/NOT NULL constraint failed/);
  });
});

describe("the database refuses malformed values", () => {
  test("a date that is not a YYYY-MM-DD calendar day", async () => {
    await refusedAll(
      ["2026-01-01T00:00:00.000Z", "2026-1-1", "2026-02-30", ""].map((publishedAt) => setPublication({ publishedAt })),
    );
    await setPublication({ publishedAt: "2026-02-28" });
  });

  test("a DOI that is blank, prefixed with a resolver or holds a space", async () => {
    await refusedAll(["", " ", "https://doi.org/10.1016/x", "10.1016/a b"].map((doi) => setPublication({ doi })));
    await setPublication({ doi: "10.1016/j.jmmm.2018.08.072" });
    await setPublication({ doi: null });
  });

  test("a software link that is not http or https", async () => {
    await refusedAll(["", "www.example.test", "javascript:alert(1)", "https://"].map(software));
    await software("https://example.test");
    await software(null);
  });
});
