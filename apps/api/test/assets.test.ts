import { beforeEach, expect, test } from "bun:test";

import { db } from "../db/client.js";
import { deleteCurrentAsset, putAsset } from "../services/assets/service.js";
import { createNews } from "../services/news/commands.js";

let newsId = 0;
let assetId = 0;

beforeEach(async () => {
  await db.deleteFrom("news").execute();
  await db.deleteFrom("asset").execute();
  await db.deleteFrom("member").execute();

  const member = await db
    .insertInto("member")
    .values({
      dni: "30000001",
      slug: "m-30000001",
      email: "owner@example.test",
      passwordHash: "x",
      firstName: "Owner",
      lastName: "Test",
      maternalName: null,
      birthDate: null,
      isActive: 1,
      roleCode: "researcher",
      memberTypeCode: "researcher",
      prefixCode: null,
      genderCode: null,
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
    })
    .executeTakeFirstOrThrow();
  newsId = await createNews({
    statusCode: "published",
    authorId: Number(member.insertId),
    newsKindCode: "general",
    translations: { es: { title: "t", summary: "s", body: "b" }, en: { title: "t", summary: "s", body: "b" } },
  });

  const asset = await db
    .insertInto("asset")
    .values({
      storageKey: "test/photo.png",
      mimeDetected: "image/png",
      ext: "png",
      sizeBytes: 1,
      sha256: "0",
      createdAt: "2026-01-01",
      deletedAt: null,
    })
    .executeTakeFirstOrThrow();
  assetId = Number(asset.insertId);
  await db.updateTable("news").set({ photoAssetId: assetId }).where("id", "=", newsId).execute();
});

async function assetRow(id = assetId) {
  return db.selectFrom("asset").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
}

async function newsPhotoAssetId() {
  const row = await db.selectFrom("news").select("photoAssetId").where("id", "=", newsId).executeTakeFirstOrThrow();
  return row.photoAssetId;
}

test("a delete empties the slot and records when the file was retired", async () => {
  await deleteCurrentAsset({ ownerType: "news", ownerId: newsId, slot: "photo", actorId: null });
  expect(await newsPhotoAssetId()).toBeNull();
  expect((await assetRow()).deletedAt).not.toBeNull();
});

test("a replacement points the slot at the new file and retires the old one", async () => {
  const file = new File([new Uint8Array([1, 2])], "next.png", { type: "image/png" });
  await putAsset({ ownerType: "news", ownerId: newsId, slot: "photo", file, actorId: null });
  const current = await newsPhotoAssetId();
  expect(current).not.toBe(assetId);
  expect((await assetRow(current!)).deletedAt).toBeNull();
  expect((await assetRow()).deletedAt).not.toBeNull();
});
