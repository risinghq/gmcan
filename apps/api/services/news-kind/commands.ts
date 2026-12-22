import type { NewsKindTranslations } from "@gmcan/contracts/admin";

import { db } from "../../db/client.js";

export async function createNewsKind(translations: NewsKindTranslations) {
  const kind = await db
    .insertInto("news_kind")
    .values({ translations: JSON.stringify(translations) })
    .returning("id")
    .executeTakeFirstOrThrow();
  return kind.id;
}

export async function updateNewsKind(id: number, translations: NewsKindTranslations) {
  await db
    .updateTable("news_kind")
    .set({ translations: JSON.stringify(translations) })
    .where("id", "=", id)
    .returning("id")
    .executeTakeFirstOrThrow();
}

export async function deleteNewsKind(id: number) {
  await db.deleteFrom("news_kind").where("id", "=", id).execute();
}
