import type {
  AboutWrite,
  EquipmentFields,
  GroupWrite,
  InGroup,
  MethodWrite,
  ResearchLineWrite,
  SoftwareWrite,
} from "@gmcan/contracts/admin";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";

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
        futureWork: tr.futureWork,
        publicationsSection: tr.publicationsSection,
        projectsSection: tr.projectsSection,
      })),
    ),
  ]);
  return true;
}

/** Replaces every translation of the about page together. Returns false when it does not exist. */
export async function updateAbout(id: number, data: AboutWrite): Promise<boolean> {
  const exists = await db.selectFrom("about").select("id").where("id", "=", id).executeTakeFirst();
  if (!exists) return false;
  await atomic([
    db.updateTable("about").set({ updatedAt: new Date().toISOString() }).where("id", "=", id),
    db.deleteFrom("about_translation").where("aboutId", "=", id),
    db.insertInto("about_translation").values(
      Object.entries(data.translations).map(([locale, tr]) => ({
        aboutId: id,
        locale,
        description: tr.description,
        objectivesContent: JSON.stringify(tr.objectivesContent),
        servicesContent: JSON.stringify(tr.servicesContent),
      })),
    ),
  ]);
  return true;
}

export async function createResearchLine(data: InGroup<ResearchLineWrite>) {
  const now = new Date().toISOString();
  const results = await atomic([
    db.insertInto("research_line").values({ groupId: data.groupId, createdAt: now, updatedAt: now }),
    db.insertInto("research_line_translation").values(
      Object.entries(data.translations).map(([locale, tr]) => ({
        researchLineId: lastInsertId("research_line"),
        locale,
        name: tr.name,
        description: tr.description,
      })),
    ),
  ]);
  return insertedId(results, 0);
}

export async function updateResearchLine(id: number, data: ResearchLineWrite) {
  await atomic([
    db.deleteFrom("research_line_translation").where("researchLineId", "=", id),
    db.insertInto("research_line_translation").values(
      Object.entries(data.translations).map(([locale, row]) => ({
        researchLineId: id,
        locale,
        name: row.name,
        description: row.description,
      })),
    ),
  ]);
}

export async function deleteResearchLine(id: number) {
  await db.deleteFrom("research_line").where("id", "=", id).execute();
}

export async function createMethod(data: InGroup<MethodWrite>) {
  const now = new Date().toISOString();
  const results = await atomic([
    db.insertInto("method").values({ groupId: data.groupId, createdAt: now, updatedAt: now }),
    db.insertInto("method_translation").values(
      Object.entries(data.translations).map(([locale, tr]) => ({
        methodId: lastInsertId("method"),
        locale,
        name: tr.name,
        description: tr.description,
      })),
    ),
  ]);
  return insertedId(results, 0);
}

export async function updateMethod(id: number, data: MethodWrite) {
  await atomic([
    db.deleteFrom("method_translation").where("methodId", "=", id),
    db.insertInto("method_translation").values(
      Object.entries(data.translations).map(([locale, row]) => ({
        methodId: id,
        locale,
        name: row.name,
        description: row.description,
      })),
    ),
  ]);
}

export async function deleteMethod(id: number) {
  await db.deleteFrom("method").where("id", "=", id).execute();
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
