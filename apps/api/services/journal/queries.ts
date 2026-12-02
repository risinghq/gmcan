import { db } from "../../db/client.js";

export async function listJournals() {
  return db.selectFrom("journal").selectAll().execute();
}

export async function getJournal(id: number) {
  return db.selectFrom("journal").selectAll().where("id", "=", id).executeTakeFirst();
}
