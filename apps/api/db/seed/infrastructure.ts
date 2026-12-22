import { db } from "../client.js";
import { insertInChunks } from "./chunks.js";
import { seedData } from "./data.js";
import { today } from "./rows.js";

const groupId = seedData.group.id;

export async function seedEquipment() {
  await insertInChunks(
    seedData.equipment.map((item) => ({ ...item, groupId, createdAt: today, updatedAt: today })),
    (chunk) =>
      db
        .insertInto("equipment")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedSoftware() {
  await insertInChunks(
    seedData.software.map((item) => ({
      id: item.id,
      moreInfo: item.moreInfo,
      translations: JSON.stringify(item.translations),
      groupId,
      createdAt: today,
      updatedAt: today,
    })),
    (chunk) =>
      db
        .insertInto("software")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedAbout() {
  const about = seedData.about;
  await db
    .insertInto("about")
    .values({
      id: about.id,
      groupId,
      translations: JSON.stringify(about.translations),
      createdAt: today,
      updatedAt: today,
    })
    .onConflict((oc) => oc.doNothing())
    .execute();
}
