import type { Compilable, RawBuilder } from "kysely";

import { atomic, db, lastInsertId } from "../../db/client.js";
import { invalidRequest, notFound } from "../../lib/errors/app-error.js";
import { extensionOf } from "../../lib/mime.js";
import { getObject, putObject } from "../../storage/bucket.js";
import { baseName, sha256, storageKeyFor } from "./files.js";
import { getSlotAssetId, requireSlot, setSlotAsset } from "./repo.js";
import type { AssetDeleteRequest, AssetWriteRequest, OpenAsset, OwnerType, SlotFile } from "./types.js";

function nowIso(): string {
  return new Date().toISOString();
}

function retire(assetId: number, action: "replace" | "soft_delete", actorId: number | null): Compilable[] {
  return [
    db.updateTable("asset").set({ deletedAt: nowIso() }).where("id", "=", assetId),
    db.insertInto("asset_audit").values({ action, assetId, actorId, reason: null, createdAt: nowIso() }),
  ];
}

export async function putAsset(input: AssetWriteRequest): Promise<void> {
  await atomic(await slotWrite(input.ownerType, input.slot, input.ownerId, input));
}

/**
 * Stores the file in the bucket and returns the statements that point the slot at it, for the
 * owner's own `atomic()` batch, so the record and its file commit together. A new owner passes the
 * id expression of its insert earlier in the batch. With no file, there is nothing to write.
 */
export async function slotWrite(
  ownerType: OwnerType,
  slot: string,
  ownerId: number | RawBuilder<number>,
  upload: SlotFile | null,
): Promise<Compilable[]> {
  if (!upload) return [];
  const { kind } = requireSlot(ownerType, slot);
  const previousAssetId = typeof ownerId === "number" ? await getSlotAssetId(ownerType, ownerId, slot) : null;

  const buffer = new Uint8Array(await upload.file.arrayBuffer());
  const storageKey = storageKeyFor(upload.file.name, kind);
  if (!storageKey) throw invalidRequest("Invalid file type");
  await putObject(storageKey, buffer);

  const queries: Compilable[] = [
    db.insertInto("asset").values({
      storageKey,
      mimeDetected: upload.file.type || "application/octet-stream",
      ext: extensionOf(upload.file.name),
      fileName: baseName(upload.file.name),
      sizeBytes: buffer.byteLength,
      sha256: sha256(buffer),
      createdAt: nowIso(),
      deletedAt: null,
    }),
    setSlotAsset(ownerType, ownerId, slot, lastInsertId("asset")),
  ];
  if (previousAssetId) queries.push(...retire(previousAssetId, "replace", upload.actorId));

  // The new asset stays the newest asset row, so lastInsertId still names it after the earlier statements.
  queries.push(
    db.insertInto("asset_audit").values({
      action: "upload",
      assetId: lastInsertId("asset"),
      actorId: upload.actorId,
      reason: null,
      createdAt: nowIso(),
    }),
  );
  return queries;
}

export async function deleteCurrentAsset(input: AssetDeleteRequest): Promise<void> {
  const assetId = await getSlotAssetId(input.ownerType, input.ownerId, input.slot);
  if (!assetId) throw notFound("The slot holds no file");

  await atomic([
    setSlotAsset(input.ownerType, input.ownerId, input.slot, null),
    ...retire(assetId, "soft_delete", input.actorId),
  ]);
}

/** The stored file of a live asset and the name it downloads as. */
export async function openAsset(assetId: number): Promise<OpenAsset> {
  const row = await db
    .selectFrom("asset")
    .select(["storageKey", "fileName", "ext"])
    .where("id", "=", assetId)
    .where("deletedAt", "is", null)
    .executeTakeFirst();
  if (!row) throw notFound("File not found");

  const object = await getObject(row.storageKey);
  if (!object) throw notFound("File not found");
  return { object, downloadName: row.fileName ?? (row.ext ? `${assetId}.${row.ext}` : String(assetId)) };
}
