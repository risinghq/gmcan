import type { UniversityTranslations } from "@gmcan/contracts/admin";

import { db } from "../../db/client.js";

export async function createUniversity(translations: UniversityTranslations) {
  const university = await db
    .insertInto("university")
    .values({ translations: JSON.stringify(translations) })
    .returning("id")
    .executeTakeFirstOrThrow();
  return university.id;
}

export async function updateUniversity(id: number, translations: UniversityTranslations) {
  await db
    .updateTable("university")
    .set({ translations: JSON.stringify(translations) })
    .where("id", "=", id)
    .returning("id")
    .executeTakeFirstOrThrow();
}

export async function deleteUniversity(id: number) {
  await db.deleteFrom("university").where("id", "=", id).execute();
}
