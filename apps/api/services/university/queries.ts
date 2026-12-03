import { db } from "../../db/client.js";
import { byLocale } from "../../lib/translations.js";

export async function listUniversityTranslations() {
  const rows = await db
    .selectFrom("university")
    .innerJoin("university_translation", "university_translation.universityId", "university.id")
    .select(["university.id as id", "university_translation.locale as locale", "university_translation.name as name"])
    .execute();
  const ids = [...new Set(rows.map((row) => row.id))];
  return ids.map((id) => ({
    id,
    translations: byLocale(
      rows.filter((row) => row.id === id),
      (row) => ({ name: row.name }),
    ),
  }));
}

/** The university with its translations keyed by locale, or undefined when no university has this id. */
export async function getUniversityTranslations(id: number) {
  const row = await db.selectFrom("university").select("id").where("id", "=", id).executeTakeFirst();
  if (!row) return undefined;
  const translations = await db
    .selectFrom("university_translation")
    .select(["locale", "name"])
    .where("universityId", "=", id)
    .execute();
  return { id, translations: byLocale(translations, (tr) => ({ name: tr.name })) };
}
