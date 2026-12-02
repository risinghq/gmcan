import { db } from "../../db/client.js";

export async function listUniversityTranslations() {
  const rows = await db
    .selectFrom("university")
    .innerJoin("university_translation", "university_translation.universityId", "university.id")
    .select(["university.id as id", "university_translation.locale as locale", "university_translation.name as name"])
    .execute();
  const byId = new Map<number, Record<string, { name: string }>>();
  for (const row of rows) {
    const current = byId.get(row.id) ?? {};
    current[row.locale] = { name: row.name };
    byId.set(row.id, current);
  }
  return Array.from(byId.entries()).map(([id, translations]) => ({ id, translations }));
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
  return { id, translations: Object.fromEntries(translations.map((tr) => [tr.locale, { name: tr.name }])) };
}
