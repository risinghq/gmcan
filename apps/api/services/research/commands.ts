import type { InGroup, MethodWrite, ResearchLineWrite } from "@gmcan/contracts/admin";
import type { RawBuilder } from "kysely";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";
import { slotWrite } from "../assets/service.js";
import type { SlotFile } from "../assets/types.js";

type RowRef = number | RawBuilder<number>;

function lineTranslationsInsert(researchLineId: RowRef, translations: ResearchLineWrite["translations"]) {
  return db.insertInto("research_line_translation").values(
    Object.entries(translations).map(([locale, tr]) => ({
      researchLineId,
      locale,
      name: tr.name,
      description: tr.description,
      systems: tr.systems,
      thesisTopics: JSON.stringify(tr.thesisTopics),
    })),
  );
}

function lineMethodsInsert(researchLineId: RowRef, methodIds: number[]) {
  if (methodIds.length === 0) return [];
  return [db.insertInto("research_line_method").values(methodIds.map((methodId) => ({ researchLineId, methodId })))];
}

function methodTranslationsInsert(methodId: RowRef, translations: MethodWrite["translations"]) {
  return db.insertInto("method_translation").values(
    Object.entries(translations).map(([locale, tr]) => ({
      methodId,
      locale,
      name: tr.name,
      summary: tr.summary,
      description: tr.description,
    })),
  );
}

function methodSoftwareInsert(methodId: RowRef, softwareIds: number[]) {
  if (softwareIds.length === 0) return [];
  return [db.insertInto("method_software").values(softwareIds.map((softwareId) => ({ methodId, softwareId })))];
}

export async function createResearchLine(data: InGroup<ResearchLineWrite>, photo: SlotFile | null = null) {
  const now = new Date().toISOString();
  const researchLineId = lastInsertId("research_line");
  const results = await atomic([
    db.insertInto("research_line").values({ groupId: data.groupId, glyph: data.glyph, createdAt: now, updatedAt: now }),
    lineTranslationsInsert(researchLineId, data.translations),
    ...lineMethodsInsert(researchLineId, data.methodIds),
    ...(await slotWrite("research_line", "photo", researchLineId, photo)),
  ]);
  return insertedId(results, 0);
}

export async function updateResearchLine(id: number, data: ResearchLineWrite, photo: SlotFile | null = null) {
  await atomic([
    db
      .updateTable("research_line")
      .set({ glyph: data.glyph, updatedAt: new Date().toISOString() })
      .where("id", "=", id),
    db.deleteFrom("research_line_translation").where("researchLineId", "=", id),
    lineTranslationsInsert(id, data.translations),
    db.deleteFrom("research_line_method").where("researchLineId", "=", id),
    ...lineMethodsInsert(id, data.methodIds),
    ...(await slotWrite("research_line", "photo", id, photo)),
  ]);
}

export async function deleteResearchLine(id: number) {
  await db.deleteFrom("research_line").where("id", "=", id).execute();
}

export async function createMethod(data: InGroup<MethodWrite>, photo: SlotFile | null = null) {
  const now = new Date().toISOString();
  const methodId = lastInsertId("method");
  const results = await atomic([
    db.insertInto("method").values({ groupId: data.groupId, glyph: data.glyph, createdAt: now, updatedAt: now }),
    methodTranslationsInsert(methodId, data.translations),
    ...methodSoftwareInsert(methodId, data.softwareIds),
    ...(await slotWrite("method", "photo", methodId, photo)),
  ]);
  return insertedId(results, 0);
}

export async function updateMethod(id: number, data: MethodWrite, photo: SlotFile | null = null) {
  await atomic([
    db.updateTable("method").set({ glyph: data.glyph, updatedAt: new Date().toISOString() }).where("id", "=", id),
    db.deleteFrom("method_translation").where("methodId", "=", id),
    methodTranslationsInsert(id, data.translations),
    db.deleteFrom("method_software").where("methodId", "=", id),
    ...methodSoftwareInsert(id, data.softwareIds),
    ...(await slotWrite("method", "photo", id, photo)),
  ]);
}

export async function deleteMethod(id: number) {
  await db.deleteFrom("method").where("id", "=", id).execute();
}
