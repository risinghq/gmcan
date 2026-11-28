import { type Compilable, sql } from "kysely";

import { db, queryInChunks } from "../../db/client.js";
import { badRequest, notFound } from "../../lib/errors/app-error.js";
import { slotPolicy } from "./policy.js";
import type { OwnerType } from "./types.js";

export function requireSlot(ownerType: OwnerType, slot: string) {
  const policy = slotPolicy(ownerType, slot);
  if (!policy) throw badRequest(`Unsupported slot '${slot}' for ownerType '${ownerType}'`);
  return policy;
}

/** The asset id the slot points at, or null when it is empty. Throws 404 when the owner does not exist. */
export async function getSlotAssetId(ownerType: OwnerType, ownerId: number, slot: string): Promise<number | null> {
  const { column } = requireSlot(ownerType, slot);
  const { rows } = await sql<{ assetId: number | null }>`
    select ${sql.ref(column)} as assetId from ${sql.table(ownerType)} where id = ${ownerId}`.execute(db);
  if (rows.length === 0) throw notFound("Owner not found");
  return rows[0]!.assetId;
}

/** A statement that points the slot at `assetId`, for an `atomic()` batch. */
export function setSlotAsset(ownerType: OwnerType, ownerId: number, slot: string, assetId: unknown): Compilable {
  const { column } = requireSlot(ownerType, slot);
  const query = sql`update ${sql.table(ownerType)} set ${sql.ref(column)} = ${assetId} where id = ${ownerId}`;
  return { compile: () => query.compile(db) };
}

export type ActiveAsset = { id: number; visibility: string };

/** The active asset each owner's slot points at, in one query per 90 owners. Empty slots are absent. */
export async function getActiveAssets(
  ownerType: OwnerType,
  ownerIds: number[],
  slot: string,
): Promise<Map<number, ActiveAsset>> {
  const { column } = requireSlot(ownerType, slot);

  const rows = await queryInChunks(ownerIds, async (chunk) => {
    const result = await sql<{ ownerId: number; id: number; visibility: string }>`
      select owner.id as ownerId, asset.id as id, asset.visibility as visibility
      from ${sql.table(ownerType)} as owner
      join asset on asset.id = owner.${sql.ref(column)} and asset.lifecycleStatus = 'active'
      where owner.id in (${sql.join(chunk)})`.execute(db);
    return result.rows;
  });

  return new Map(rows.map((row) => [row.ownerId, { id: row.id, visibility: row.visibility }]));
}
