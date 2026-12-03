import { beforeEach, expect, test } from "bun:test";

import { env } from "cloudflare:workers";

import { app } from "../app.js";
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

test("an asset is served cached inline and as a named attachment on download", async () => {
  await env.STORAGE.put("test/photo.png", new Uint8Array([7, 8, 9]));

  const inline = await app.request(`/api/assets/${assetId}`);
  expect(inline.status).toBe(200);
  expect(inline.headers.get("Content-Type")).toBe("image/png");
  expect(inline.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
  expect(inline.headers.get("Content-Disposition")).toBeNull();
  expect(new Uint8Array(await inline.arrayBuffer())).toEqual(new Uint8Array([7, 8, 9]));

  const download = await app.request(`/api/assets/${assetId}/download`);
  expect(download.headers.get("Content-Disposition")).toBe(
    `attachment; filename="${assetId}.png"; filename*=UTF-8''${assetId}.png`,
  );
  expect(download.headers.get("Cache-Control")).not.toContain("immutable");
});

test("a download carries the name the file was uploaded with", async () => {
  const file = new File([new Uint8Array([1, 2])], "C:\\fotos\\Año nuevo (1).png", { type: "image/png" });
  await putAsset({ ownerType: "news", ownerId: newsId, slot: "photo", file, actorId: null });

  const download = await app.request(`/api/assets/${await newsPhotoAssetId()}/download`);
  expect(download.headers.get("Content-Disposition")).toBe(
    "attachment; filename=\"A_o nuevo (1).png\"; filename*=UTF-8''A%C3%B1o%20nuevo%20%281%29.png",
  );
});

test("a retired asset is not served", async () => {
  await deleteCurrentAsset({ ownerType: "news", ownerId: newsId, slot: "photo", actorId: null });
  expect((await app.request(`/api/assets/${assetId}`)).status).toBe(404);
});
