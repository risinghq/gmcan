import type { Locale } from "@gmcan/contracts/locale";

import { db } from "../../db/client.js";
import { parseTranslations, translated } from "../../lib/translations.js";

/** Every news category by name. */
export function newsKindsQuery(locale: Locale) {
  return db
    .selectFrom("news_kind")
    .select(["id", translated("news_kind", locale)("name").as("name")])
    .orderBy("name");
}

/** The category with its translations keyed by locale, or undefined when no category has this id. */
export async function getNewsKind(id: number) {
  const row = await db
    .selectFrom("news_kind")
    .selectAll()
    .select((eb) =>
      eb.exists(eb.selectFrom("news").select("news.id").whereRef("news.newsKindId", "=", "news_kind.id")).as("inUse"),
    )
    .where("id", "=", id)
    .executeTakeFirst();
  return row && { id, inUse: Boolean(row.inUse), translations: parseTranslations("news_kind", row) };
}
