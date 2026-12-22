import { db } from "../../db/client.js";
import { parseTranslations } from "../../lib/translations.js";

export async function listUniversityTranslations() {
  const rows = await db.selectFrom("university").selectAll().orderBy("id").execute();
  return rows.map((row) => ({ id: row.id, translations: parseTranslations("university", row) }));
}

/** The university with its translations keyed by locale, or undefined when no university has this id. */
export async function getUniversityTranslations(id: number) {
  const row = await db
    .selectFrom("university")
    .selectAll()
    .select((eb) =>
      eb
        .exists(
          eb
            .selectFrom("publication")
            .select("publication.id")
            .whereRef("publication.universityId", "=", "university.id"),
        )
        .as("inUse"),
    )
    .where("id", "=", id)
    .executeTakeFirst();
  return row && { id, inUse: Boolean(row.inUse), translations: parseTranslations("university", row) };
}
