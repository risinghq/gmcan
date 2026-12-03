import { db, queryInChunks } from "../../db/client.js";
import { deleteObjects, listObjects, type ListedObject } from "../../storage/bucket.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** An upload puts its object before its row commits, so a younger object with no row may be mid-upload. */
const ORPHAN_GRACE_MS = DAY_MS;

/** A retired asset's file stays restorable by hand for this long. */
const RETIRED_RETENTION_MS = 30 * DAY_MS;

/**
 * Deletes the bucket objects no live asset needs: objects with no asset row, and objects of assets
 * retired past the retention. Asset rows stay, because `asset_audit` references them.
 */
export async function purgeBucket(now = new Date()): Promise<void> {
  for await (const page of listObjects()) {
    await deleteObjects(await purgeableKeys(page, now));
  }
}

async function purgeableKeys(page: ListedObject[], now: Date): Promise<string[]> {
  const rows = await queryInChunks(
    page.map((object) => object.key),
    (keys) => db.selectFrom("asset").select(["storageKey", "deletedAt"]).where("storageKey", "in", keys).execute(),
  );
  const deletedAt = new Map(rows.map((row) => [row.storageKey, row.deletedAt]));

  return page
    .filter((object) => {
      if (!deletedAt.has(object.key)) return now.getTime() - object.uploaded.getTime() > ORPHAN_GRACE_MS;
      const retired = deletedAt.get(object.key);
      return retired != null && now.getTime() - Date.parse(retired) > RETIRED_RETENTION_MS;
    })
    .map((object) => object.key);
}
