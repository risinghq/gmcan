import type { Compilable } from "kysely";

import { atomic, db, lastInsertId } from "../../db/client.js";
import { invalidRequest, notFound } from "../../lib/errors/app-error.js";
import { baseName, extensionOf, normalizeAssetKey, saveUploadedFile, sha256Buffer } from "../../lib/upload.js";
import { getSlotAssetId, requireSlot, setSlotAsset } from "./repo.js";
import type { AssetDeleteRequest, AssetWriteRequest, LiveAsset } from "./types.js";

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
  const { kind } = requireSlot(input.ownerType, input.slot);
  const previousAssetId = await getSlotAssetId(input.ownerType, input.ownerId, input.slot);

  const buffer = new Uint8Array(await input.file.arrayBuffer());
  const storageKey = await saveUploadedFile(input.file, { kind, bytes: buffer });
  if (!storageKey) throw invalidRequest("Invalid file type");

  const queries: Compilable[] = [
    db.insertInto("asset").values({
      storageKey,
      mimeDetected: input.file.type || "application/octet-stream",
      ext: extensionOf(input.file.name),
      fileName: baseName(input.file.name),
      sizeBytes: buffer.byteLength,
      sha256: sha256Buffer(buffer),
      createdAt: nowIso(),
      deletedAt: null,
    }),
    setSlotAsset(input.ownerType, input.ownerId, input.slot, lastInsertId("asset")),
  ];
  if (previousAssetId) queries.push(...retire(previousAssetId, "replace", input.actorId));

  // The new asset stays the newest asset row, so lastInsertId still names it after the earlier statements.
  queries.push(
    db.insertInto("asset_audit").values({
      action: "upload",
      assetId: lastInsertId("asset"),
      actorId: input.actorId,
      reason: null,
      createdAt: nowIso(),
    }),
  );
  await atomic(queries);
}

export async function deleteCurrentAsset(input: AssetDeleteRequest): Promise<void> {
  const assetId = await getSlotAssetId(input.ownerType, input.ownerId, input.slot);
  if (!assetId) throw notFound("The slot holds no file");

  await atomic([
    setSlotAsset(input.ownerType, input.ownerId, input.slot, null),
    ...retire(assetId, "soft_delete", input.actorId),
  ]);
}

export async function liveAsset(assetId: number): Promise<LiveAsset> {
  const row = await db
    .selectFrom("asset")
    .select(["storageKey", "fileName", "ext"])
    .where("id", "=", assetId)
    .where("deletedAt", "is", null)
    .executeTakeFirst();
  if (!row) throw notFound("File not found");

  const key = normalizeAssetKey(row.storageKey);
  if (!key) throw invalidRequest("Invalid asset key");
  return { key, downloadName: row.fileName ?? (row.ext ? `${assetId}.${row.ext}` : String(assetId)) };
}
