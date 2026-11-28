/* eslint-disable no-await-in-loop */
import fs from "node:fs";
import path from "node:path";

import type { AssetTarget } from "@gmcan/contracts/admin";

import { assetExists, putObject, sha256Buffer } from "../../lib/upload.js";
import { setSlotAsset } from "../../services/assets/repo.js";
import { db } from "../client.js";
import { seedData } from "./data.js";
import { memberIdsByEmail } from "./members.js";

const SEED_SOURCE_ROOT = path.resolve(process.cwd(), "assets/seed-src");

type SeedSlot = AssetTarget & { source: string };

function photoSlots(
  ownerType: "news" | "method" | "research_line" | "about",
  items: Array<{ id: number; photo: string | null }>,
): SeedSlot[] {
  return items.flatMap((item) =>
    item.photo ? [{ ownerType, ownerId: item.id, slot: "photo", source: item.photo } as const] : [],
  );
}

async function seedSlots(): Promise<SeedSlot[]> {
  const { group, about, members, publications } = seedData;
  const memberIds = await memberIdsByEmail();

  const memberPhotos = members.flatMap((member): SeedSlot[] => {
    if (!member.photo) return [];
    const ownerId = memberIds.get(member.email);
    if (ownerId === undefined) throw new Error(`Seed member not found: ${member.email}`);
    return [{ ownerType: "member", ownerId, slot: "photo", source: member.photo }];
  });

  const publicationFiles = publications.flatMap((publication): SeedSlot[] =>
    publication.file
      ? [{ ownerType: "publication", ownerId: publication.id, slot: "file", source: publication.file }]
      : [],
  );

  const groupSlots = Object.entries(group.assets) as Array<[keyof typeof group.assets, string]>;
  const groupImages = groupSlots.map(([slot, source]): SeedSlot => ({
    ownerType: "research_group",
    ownerId: group.id,
    slot,
    source,
  }));

  return [
    ...memberPhotos,
    ...photoSlots("news", seedData.news),
    ...photoSlots("research_line", seedData.researchLines),
    ...photoSlots("method", seedData.methods),
    ...photoSlots("about", [about]),
    ...publicationFiles,
    ...groupImages,
  ];
}

function resolveSeedPath(source: string): string {
  const candidate = path.resolve(SEED_SOURCE_ROOT, source);
  const relative = path.relative(SEED_SOURCE_ROOT, candidate);
  if (relative.startsWith("..") || path.isAbsolute(relative) || !fs.existsSync(candidate)) {
    throw new Error(`Seed asset source not found: ${source}`);
  }
  return candidate;
}

function guessMimeByExt(ext: string): string {
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "svg") return "image/svg+xml";
  if (ext === "pdf") return "application/pdf";
  return "application/octet-stream";
}

export async function seedAssets() {
  const now = new Date().toISOString();
  for (const slot of await seedSlots()) {
    const filePath = resolveSeedPath(slot.source);
    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(filePath).slice(1).toLowerCase();
    const sha256 = sha256Buffer(buffer);
    const storageKey = `${sha256}.${ext}`;
    const mimeDetected = guessMimeByExt(ext);

    if (!(await assetExists(storageKey))) await putObject(storageKey, buffer);

    await db
      .insertInto("asset")
      .values({
        storageKey,
        bucket: "r2",
        mimeDetected,
        ext,
        sizeBytes: buffer.byteLength,
        sha256,
        visibility: "public",
        lifecycleStatus: "active",
        createdBy: null,
        createdAt: now,
        deletedAt: null,
      })
      .onConflict((oc) =>
        oc.column("storageKey").doUpdateSet({
          mimeDetected,
          ext,
          sizeBytes: buffer.byteLength,
          sha256,
          lifecycleStatus: "active",
          deletedAt: null,
        }),
      )
      .execute();

    const asset = await db.selectFrom("asset").select("id").where("storageKey", "=", storageKey).executeTakeFirst();
    if (!asset) throw new Error(`Asset row not found for storageKey=${storageKey}`);
    await db.executeQuery(setSlotAsset(slot.ownerType, slot.ownerId, slot.slot, asset.id).compile());
  }
}
