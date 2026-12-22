import type { AboutWrite, EquipmentFields, GroupWrite, InGroup, SoftwareWrite } from "@gmcan/contracts/admin";

import { atomic, db } from "../../db/client.js";
import { slotWrite } from "../assets/service.js";
import type { SlotFile } from "../assets/types.js";

/** Returns false when the group does not exist. */
export async function updateGroup(id: number, data: GroupWrite): Promise<boolean> {
  const updated = await db
    .updateTable("research_group")
    .set({
      email: data.email,
      phone: data.phone,
      translations: JSON.stringify(data.translations),
      updatedAt: new Date().toISOString(),
    })
    .where("id", "=", id)
    .returning("id")
    .executeTakeFirst();
  return updated !== undefined;
}

/** Returns false when the about page does not exist. */
export async function updateAbout(id: number, data: AboutWrite, photo: SlotFile | null = null): Promise<boolean> {
  const exists = await db.selectFrom("about").select("id").where("id", "=", id).executeTakeFirst();
  if (!exists) return false;
  await atomic([
    db
      .updateTable("about")
      .set({ translations: JSON.stringify(data.translations), updatedAt: new Date().toISOString() })
      .where("id", "=", id),
    ...(await slotWrite("about", "photo", id, photo)),
  ]);
  return true;
}

export async function createSoftware(data: InGroup<SoftwareWrite>) {
  const now = new Date().toISOString();
  const software = await db
    .insertInto("software")
    .values({
      moreInfo: data.moreInfo,
      groupId: data.groupId,
      translations: JSON.stringify(data.translations),
      createdAt: now,
      updatedAt: now,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return software.id;
}

export async function updateSoftware(id: number, data: SoftwareWrite) {
  await db
    .updateTable("software")
    .set({
      moreInfo: data.moreInfo,
      translations: JSON.stringify(data.translations),
      updatedAt: new Date().toISOString(),
    })
    .where("id", "=", id)
    .execute();
}

export async function deleteSoftware(id: number) {
  await db.deleteFrom("software").where("id", "=", id).execute();
}

export async function createEquipment(data: InGroup<EquipmentFields>) {
  const now = new Date().toISOString();
  const result = await db
    .insertInto("equipment")
    .values({ ...data, createdAt: now, updatedAt: now })
    .executeTakeFirst();
  return Number(result.insertId);
}

export async function updateEquipment(id: number, data: EquipmentFields) {
  await db
    .updateTable("equipment")
    .set({ ...data, gpu: data.gpu ?? null, updatedAt: new Date().toISOString() })
    .where("id", "=", id)
    .execute();
}

export async function deleteEquipment(id: number) {
  await db.deleteFrom("equipment").where("id", "=", id).execute();
}
