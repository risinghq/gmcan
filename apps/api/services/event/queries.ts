import type { Locale } from "@gmcan/contracts/locale";

import { db } from "../../db/client.js";
import { byLocale } from "../../lib/translations.js";

function localizedEventQuery(locale: Locale) {
  return db
    .selectFrom("event")
    .innerJoin("event_translation", (join) =>
      join.onRef("event_translation.eventId", "=", "event.id").on("event_translation.locale", "=", locale),
    )
    .select([
      "event.id as id",
      "event_translation.name as name",
      "event_translation.city as city",
      "event_translation.country as country",
    ]);
}

export async function listEventsLocalized(locale: Locale) {
  return localizedEventQuery(locale).execute();
}

export async function listAdminEvents(locale: Locale) {
  return localizedEventQuery(locale).orderBy("event_translation.name", "asc").execute();
}

export async function getEventLocalized(id: number, locale: Locale) {
  return localizedEventQuery(locale).where("event.id", "=", id).executeTakeFirst();
}

/** The event with its translations keyed by locale, or undefined when no event has this id. */
export async function getEventTranslations(id: number) {
  const row = await db.selectFrom("event").select(["id"]).where("id", "=", id).executeTakeFirst();
  if (!row) return undefined;

  const translations = await db
    .selectFrom("event_translation")
    .select(["locale", "name", "city", "country"])
    .where("eventId", "=", id)
    .execute();

  return {
    id,
    translations: byLocale(translations, (tr) => ({ name: tr.name, city: tr.city, country: tr.country })),
  };
}
