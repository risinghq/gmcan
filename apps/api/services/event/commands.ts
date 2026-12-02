import type { EventTranslations } from "@gmcan/contracts/admin";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";
import type { EventTranslationTable } from "../../db/schema.js";

export async function createEvent(translations: EventTranslations) {
  const results = await atomic([
    db.insertInto("event").defaultValues(),
    db.insertInto("event_translation").values(
      Object.entries(translations).map(([locale, tr]) => ({
        eventId: lastInsertId("event"),
        locale,
        name: tr.name,
        city: tr.city,
        country: tr.country,
      })),
    ),
  ]);
  return insertedId(results, 0);
}

export async function updateEvent(id: number, translations: EventTranslations) {
  await db.selectFrom("event").select("id").where("id", "=", id).executeTakeFirstOrThrow();
  await atomic([
    db.deleteFrom("event_translation").where("eventId", "=", id),
    db.insertInto("event_translation").values(
      Object.entries(translations).map(([locale, tr]): Omit<EventTranslationTable, "id"> => ({
        eventId: id,
        locale,
        name: tr.name,
        city: tr.city,
        country: tr.country,
      })),
    ),
  ]);
}

export async function deleteEvent(id: number) {
  await db.deleteFrom("event").where("id", "=", id).execute();
}
