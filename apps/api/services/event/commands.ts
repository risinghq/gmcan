import type { EventTranslations } from "@gmcan/contracts/admin";

import { db } from "../../db/client.js";

export async function createEvent(translations: EventTranslations) {
  const event = await db
    .insertInto("event")
    .values({ translations: JSON.stringify(translations) })
    .returning("id")
    .executeTakeFirstOrThrow();
  return event.id;
}

export async function updateEvent(id: number, translations: EventTranslations) {
  await db
    .updateTable("event")
    .set({ translations: JSON.stringify(translations) })
    .where("id", "=", id)
    .returning("id")
    .executeTakeFirstOrThrow();
}

export async function deleteEvent(id: number) {
  await db.deleteFrom("event").where("id", "=", id).execute();
}
