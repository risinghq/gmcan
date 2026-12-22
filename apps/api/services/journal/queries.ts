import { db } from "../../db/client.js";

export async function listJournals() {
  return db
    .selectFrom("journal")
    .selectAll()
    .orderBy("name", (order) => order.collate("nocase"))
    .execute();
}

export async function getJournal(id: number) {
  const row = await db
    .selectFrom("journal")
    .selectAll()
    .select((eb) =>
      eb
        .exists(
          eb.selectFrom("publication").select("publication.id").whereRef("publication.journalId", "=", "journal.id"),
        )
        .as("inUse"),
    )
    .where("id", "=", id)
    .executeTakeFirst();
  return row && { ...row, inUse: Boolean(row.inUse) };
}
