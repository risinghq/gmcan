import type { ProjectWrite } from "@gmcan/contracts/admin";
import type { Compilable, RawBuilder } from "kysely";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";

function toProjectRow(data: ProjectWrite) {
  return {
    code: data.code,
    fundedAmountMinor: data.fundedAmountMinor,
    statusCode: data.statusCode,
    startDate: data.startDate,
    endDate: data.endDate,
    researchLineId: data.researchLineId,
    currencyCode: data.currencyCode,
    fundingSourceCode: data.fundingSourceCode,
  };
}

function insertProjectTranslations(projectId: number | RawBuilder<number>, translations: ProjectWrite["translations"]) {
  return db.insertInto("project_translation").values(
    Object.entries(translations).map(([locale, tr]) => ({
      projectId,
      locale,
      title: tr.title,
      description: tr.description,
    })),
  );
}

/** Kysely refuses an empty insert, so a project without members inserts nothing. */
function insertProjectMembers(projectId: number | RawBuilder<number>, memberIds: number[], now: string): Compilable[] {
  if (memberIds.length === 0) return [];
  return [
    db
      .insertInto("project_member")
      .values(memberIds.map((memberId) => ({ projectId, memberId, createdAt: now, updatedAt: now })))
      .onConflict((oc) => oc.columns(["projectId", "memberId"]).doNothing()),
  ];
}

function removeAbsentProjectMembers(projectId: number, memberIds: number[]) {
  const query = db.deleteFrom("project_member").where("projectId", "=", projectId);
  return memberIds.length === 0 ? query : query.where("memberId", "not in", memberIds);
}

export async function createProject(data: ProjectWrite) {
  const now = new Date().toISOString();
  const projectId = lastInsertId("project");
  const results = await atomic([
    db.insertInto("project").values({ ...toProjectRow(data), createdAt: now, updatedAt: now }),
    insertProjectTranslations(projectId, data.translations),
    ...insertProjectMembers(projectId, data.memberIds, now),
  ]);
  return insertedId(results, 0);
}

export async function updateProject(id: number, data: ProjectWrite) {
  const now = new Date().toISOString();
  await atomic([
    db
      .updateTable("project")
      .set({ ...toProjectRow(data), updatedAt: now })
      .where("id", "=", id),
    db.deleteFrom("project_translation").where("projectId", "=", id),
    insertProjectTranslations(id, data.translations),
    removeAbsentProjectMembers(id, data.memberIds),
    ...insertProjectMembers(id, data.memberIds, now),
  ]);
}

export async function deleteProject(id: number) {
  await db.deleteFrom("project").where("id", "=", id).execute();
}
