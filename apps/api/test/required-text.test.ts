import { beforeAll, describe, expect, test } from "bun:test";

import type { Updateable } from "kysely";

import { db } from "../db/client.js";
import type { PublicationTable } from "../db/schema.js";
import { seedArticle, seedGroup, seedMember } from "./factories.js";

const STAMP = { createdAt: "2026-01-01", updatedAt: "2026-01-01" };

let groupId = 0;
let publicationId = 0;

beforeAll(async () => {
  groupId = await seedGroup("required-text");
  publicationId = await seedArticle();
});

function equipment(fields: { cpu?: string; gpu?: string | null }) {
  return db
    .insertInto("equipment")
    .values({ groupId, name: "Node", cpu: "64 cores", gpu: null, ram: "256 GB", storage: "4 TB", ...fields, ...STAMP })
    .execute();
}

function member(maternalName: string | null) {
  return seedMember({ slug: "ana-torres-blank", firstName: "Ana", lastName: "Torres", maternalName });
}

function setPublication(values: Updateable<PublicationTable>) {
  return db.updateTable("publication").set(values).where("id", "=", publicationId).execute();
}

function software(moreInfo: string | null) {
  return db
    .insertInto("software")
    .values({ groupId, moreInfo, translations: "{}", ...STAMP })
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

  test("an article without its journal or issue, or with a thesis's kind", async () => {
    await refusedAll([
      setPublication({ journalId: null }),
      setPublication({ issue: null }),
      setPublication({ thesisKindCode: "phd" }),
    ]);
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
