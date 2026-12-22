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
    translations: JSON.stringify(data.translations),
  };
}

/** Kysely refuses an empty insert, so a project without members inserts nothing. */
function insertProjectMembers(projectId: number | RawBuilder<number>, memberIds: number[]): Compilable[] {
  if (memberIds.length === 0) return [];
  return [
    db
      .insertInto("project_member")
      .values(memberIds.map((memberId) => ({ projectId, memberId })))
      .onConflict((oc) => oc.doNothing()),
  ];
}

export async function createProject(data: ProjectWrite) {
  const now = new Date().toISOString();
  const results = await atomic([
    db.insertInto("project").values({ ...toProjectRow(data), createdAt: now, updatedAt: now }),
    ...insertProjectMembers(lastInsertId("project"), data.memberIds),
  ]);
  return insertedId(results, 0);
}

export async function updateProject(id: number, data: ProjectWrite) {
  await atomic([
    db
      .updateTable("project")
      .set({ ...toProjectRow(data), updatedAt: new Date().toISOString() })
      .where("id", "=", id),
    db.deleteFrom("project_member").where("projectId", "=", id),
    ...insertProjectMembers(id, data.memberIds),
  ]);
}

export async function deleteProject(id: number) {
  await db.deleteFrom("project").where("id", "=", id).execute();
}
