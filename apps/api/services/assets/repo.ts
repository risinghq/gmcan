import { type Compilable, type RawBuilder, sql } from "kysely";

import { db } from "../../db/client.js";
import { invalidRequest, notFound } from "../../lib/errors/app-error.js";
import { slotPolicy } from "./policy.js";
import type { OwnerType } from "./types.js";

export function requireSlot(ownerType: OwnerType, slot: string) {
  const policy = slotPolicy(ownerType, slot);
  if (!policy) throw invalidRequest(`Unsupported slot '${slot}' for ownerType '${ownerType}'`);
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
export function setSlotAsset(
  ownerType: OwnerType,
  ownerId: number | RawBuilder<number>,
  slot: string,
  assetId: unknown,
): Compilable {
  const { column } = requireSlot(ownerType, slot);
  const query = sql`update ${sql.table(ownerType)} set ${sql.ref(column)} = ${assetId} where id = ${ownerId}`;
  return { compile: () => query.compile(db) };
}
