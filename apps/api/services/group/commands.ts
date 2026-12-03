import type { AboutWrite, EquipmentFields, GroupWrite, InGroup, SoftwareWrite } from "@gmcan/contracts/admin";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";
import { slotWrite } from "../assets/service.js";
import type { SlotFile } from "../assets/types.js";

/** Replaces the group's fields and every translation together. Returns false when the group does not exist. */
export async function updateGroup(id: number, data: GroupWrite): Promise<boolean> {
  const exists = await db.selectFrom("research_group").select("id").where("id", "=", id).executeTakeFirst();
  if (!exists) return false;
  await atomic([
    db
      .updateTable("research_group")
      .set({ email: data.email, phone: data.phone, updatedAt: new Date().toISOString() })
      .where("id", "=", id),
    db.deleteFrom("research_group_translation").where("groupId", "=", id),
    db.insertInto("research_group_translation").values(
      Object.entries(data.translations).map(([locale, tr]) => ({
        groupId: id,
        locale,
        summary: tr.summary,
        facilities: tr.facilities,
        publicationsSection: tr.publicationsSection,
        projectsSection: tr.projectsSection,
      })),
    ),
  ]);
  return true;
}

/** Replaces every translation of the about page together. Returns false when it does not exist. */
export async function updateAbout(id: number, data: AboutWrite, photo: SlotFile | null = null): Promise<boolean> {
  const exists = await db.selectFrom("about").select("id").where("id", "=", id).executeTakeFirst();
  if (!exists) return false;
  await atomic([
    db.updateTable("about").set({ updatedAt: new Date().toISOString() }).where("id", "=", id),
    db.deleteFrom("about_translation").where("aboutId", "=", id),
    db.insertInto("about_translation").values(
      Object.entries(data.translations).map(([locale, tr]) => ({
        aboutId: id,
        locale,
        lead: tr.lead,
        description: tr.description,
        photoCaption: tr.photoCaption,
        objectives: JSON.stringify(tr.objectives),
        servicesLead: tr.servicesLead,
        services: JSON.stringify(tr.services),
      })),
    ),
    ...(await slotWrite("about", "photo", id, photo)),
  ]);
  return true;
}

export async function createSoftware(data: InGroup<SoftwareWrite>) {
  const now = new Date().toISOString();
  const results = await atomic([
    db
      .insertInto("software")
      .values({ moreInfo: data.moreInfo, groupId: data.groupId, createdAt: now, updatedAt: now }),
    db.insertInto("software_translation").values(
      Object.entries(data.translations).map(([locale, tr]) => ({
        softwareId: lastInsertId("software"),
        locale,
        name: tr.name,
        description: tr.description,
      })),
    ),
  ]);
  return insertedId(results, 0);
}

export async function updateSoftware(id: number, data: SoftwareWrite) {
  await atomic([
    db
      .updateTable("software")
      .set({ moreInfo: data.moreInfo, updatedAt: new Date().toISOString() })
      .where("id", "=", id),
    db.deleteFrom("software_translation").where("softwareId", "=", id),
    db.insertInto("software_translation").values(
      Object.entries(data.translations).map(([locale, tr]) => ({
        softwareId: id,
        locale,
        name: tr.name,
        description: tr.description,
      })),
    ),
  ]);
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
