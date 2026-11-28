import { sql } from "kysely";

import { db } from "../db/client.js";

/** Changes whenever public content may have changed, so caches keyed on it stop serving older copies. */
export async function readContentVersion(): Promise<string> {
  const row = await db.selectFrom("site_state").select("contentVersion").where("id", "=", 1).executeTakeFirstOrThrow();
  return row.contentVersion;
}

export async function bumpContentVersion(): Promise<void> {
  await db
    .updateTable("site_state")
    .set({ contentVersion: sql<string>`lower(hex(randomblob(8)))` })
    .where("id", "=", 1)
    .execute();
}
