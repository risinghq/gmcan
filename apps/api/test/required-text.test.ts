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

  test("an article without a journal", async () => {
    const insert = db
      .insertInto("journal_article")
      .values({ publicationId, journalId: null as unknown as number, issue: 1 })
      .execute();
    await expect(insert).rejects.toThrow(/NOT NULL constraint failed/);
  });
});
