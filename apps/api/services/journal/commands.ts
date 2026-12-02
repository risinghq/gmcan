import { db } from "../../db/client.js";

export interface JournalInput {
  name: string;
}

export async function createJournal(data: JournalInput) {
  const result = await db.insertInto("journal").values(data).executeTakeFirstOrThrow();
  return Number(result.insertId);
}

export async function updateJournal(id: number, data: JournalInput) {
  await db.updateTable("journal").set(data).where("id", "=", id).execute();
}

export async function deleteJournal(id: number) {
  await db.deleteFrom("journal").where("id", "=", id).execute();
}
