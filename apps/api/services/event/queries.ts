import type { Locale } from "@gmcan/contracts/locale";

import { db } from "../../db/client.js";
import { parseTranslations, translated } from "../../lib/translations.js";

function localizedEventQuery(locale: Locale) {
  const event = translated("event", locale);
  return db
    .selectFrom("event")
    .select(["event.id", event("name").as("name"), event("city").as("city"), event("country").as("country")]);
}

export async function listEventsLocalized(locale: Locale) {
  return localizedEventQuery(locale).execute();
}

export async function listAdminEvents(locale: Locale) {
  return localizedEventQuery(locale).orderBy("name", "asc").execute();
}

export async function getEventLocalized(id: number, locale: Locale) {
  return localizedEventQuery(locale).where("event.id", "=", id).executeTakeFirst();
}

/** The event with its translations keyed by locale, or undefined when no event has this id. */
export async function getEventTranslations(id: number) {
  const row = await db
    .selectFrom("event")
    .selectAll()
    .select((eb) =>
      eb
        .exists(eb.selectFrom("publication").select("publication.id").whereRef("publication.eventId", "=", "event.id"))
        .as("inUse"),
    )
    .where("id", "=", id)
    .executeTakeFirst();
  return row && { id, inUse: Boolean(row.inUse), translations: parseTranslations("event", row) };
}
