import type { UniversityTranslations } from "@gmcan/contracts/admin";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";

export async function createUniversity(translations: UniversityTranslations) {
  const results = await atomic([
    db.insertInto("university").defaultValues(),
    db.insertInto("university_translation").values(
      Object.entries(translations).map(([locale, payload]) => ({
        universityId: lastInsertId("university"),
        locale,
        name: payload.name,
      })),
    ),
  ]);
  return insertedId(results, 0);
}

export async function updateUniversity(id: number, translations: UniversityTranslations) {
  await db.selectFrom("university").select("id").where("id", "=", id).executeTakeFirstOrThrow();
  await atomic([
    db.deleteFrom("university_translation").where("universityId", "=", id),
    db
      .insertInto("university_translation")
      .values(
        Object.entries(translations).map(([locale, payload]) => ({ universityId: id, locale, name: payload.name })),
      ),
  ]);
}

export async function deleteUniversity(id: number) {
  await db.deleteFrom("university").where("id", "=", id).execute();
}
