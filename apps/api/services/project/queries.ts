import type { AdminProject, AdminProjectListItem, AdminProjectMemberListItem } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { ProjectStatusCode } from "@gmcan/contracts/public";

import { db, queryInChunks, readBatch } from "../../db/client.js";
import { FUNDING_SOURCE_LABELS } from "../../lib/labels.js";
import { parseTranslations, translated } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";
import { memberFullName } from "../member/name.js";

async function listProjectsLocalizedRows(locale: Locale, statusCode?: ProjectStatusCode, memberId?: number) {
  const text = translated("project", locale);
  let query = db
    .selectFrom("project")
    .innerJoin("research_line", "research_line.id", "project.researchLineId")
    .select([
      "project.id as id",
      text("title").as("title"),
      "project.code as code",
      "project.fundedAmountMinor as fundedAmountMinor",
      text("description").as("description"),
      "project.statusCode as statusCode",
      "project.startDate as startDate",
      "project.endDate as endDate",
      "project.researchLineId as researchLineId",
      "project.currencyCode as currencyCode",
      "project.fundingSourceCode as fundingSourceCode",
      "project.createdAt as createdAt",
      "project.updatedAt as updatedAt",
      translated("research_line", locale)("name").as("researchLine"),
    ]);
  if (statusCode !== undefined) query = query.where("project.statusCode", "=", statusCode);
  if (memberId !== undefined) {
    query = query
      .innerJoin("project_member", "project_member.projectId", "project.id")
      .where("project_member.memberId", "=", memberId);
  }
  const rows = await query.orderBy("project.id").execute();
  return rows.map((row) => Object.assign(row, { fundingSource: FUNDING_SOURCE_LABELS[row.fundingSourceCode] }));
}

async function listAdminProjectRows(locale: Locale, statusCode?: ProjectStatusCode, q?: string) {
  const text = translated("project", locale);
  let query = db
    .selectFrom("project")
    .select([
      "project.id as id",
      text("title").as("title"),
      "project.code as code",
      "project.fundedAmountMinor as fundedAmountMinor",
      text("description").as("description"),
      "project.statusCode as statusCode",
      "project.startDate as startDate",
      "project.endDate as endDate",
      "project.researchLineId as researchLineId",
      "project.currencyCode as currencyCode",
      "project.fundingSourceCode as fundingSourceCode",
    ]);

  if (statusCode !== undefined) query = query.where("project.statusCode", "=", statusCode);
  if (q) {
    const like = `%${q}%`;
    query = query.where((eb) => eb.or([eb(text("title"), "like", like), eb("project.code", "like", like)]));
  }

  return query.orderBy("project.startDate", "desc").execute();
}

export async function getAdminProject(id: number): Promise<AdminProject | undefined> {
  const [projects, members] = await readBatch([
    db.selectFrom("project").selectAll().where("id", "=", id),
    db.selectFrom("project_member").select("memberId").where("projectId", "=", id).orderBy("memberId"),
  ]);
  const project = projects[0];
  if (!project) return undefined;

  return {
    ...project,
    translations: parseTranslations("project", project),
    memberIds: members.map((row) => row.memberId),
  };
}

async function listMembersByProject(projectIds: number[]) {
  const rows = await queryInChunks(projectIds, (chunk) =>
    db
      .selectFrom("project_member")
      .innerJoin("member", "member.id", "project_member.memberId")
      .select([
        "project_member.projectId as projectId",
        "member.id as memberId",
        "member.slug as memberSlug",
        "member.firstName as firstName",
        "member.lastName as lastName",
        "member.maternalName as maternalName",
        "member.photoAssetId as photoAssetId",
      ])
      .where("project_member.projectId", "in", chunk)
      .orderBy("project_member.projectId")
      .orderBy("project_member.memberId")
      .execute(),
  );

  const membersByProject = new Map<number, ProjectMemberEntry[]>();
  for (const row of rows) {
    const name = memberFullName(row);
    const members = membersByProject.get(row.projectId) ?? [];
    members.push({
      memberId: row.memberId,
      memberSlug: row.memberSlug,
      name,
      photoUrl: assetUrl(row.photoAssetId),
    });
    membersByProject.set(row.projectId, members);
  }
  return membersByProject;
}

type ProjectMemberEntry = AdminProjectMemberListItem & { memberSlug: string };

export async function listProjectsLocalized(locale: Locale, statusCode?: ProjectStatusCode, memberId?: number) {
  const projects = await listProjectsLocalizedRows(locale, statusCode, memberId);
  if (projects.length === 0) return [];

  const membersByProject = await listMembersByProject(projects.map((project) => project.id));
  return projects.map((project) => Object.assign(project, { members: membersByProject.get(project.id) ?? [] }));
}

export async function listAdminProjects(
  locale: Locale,
  statusCode?: ProjectStatusCode,
  q?: string,
): Promise<AdminProjectListItem[]> {
  const projects = await listAdminProjectRows(locale, statusCode, q);
  if (projects.length === 0) return [];

  const membersByProject = await listMembersByProject(projects.map((project) => project.id));

  return projects.map((project) => ({
    id: project.id,
    title: project.title,
    code: project.code,
    fundedAmountMinor: project.fundedAmountMinor,
    description: project.description,
    statusCode: project.statusCode,
    startDate: project.startDate,
    endDate: project.endDate,
    researchLineId: project.researchLineId,
    currencyCode: project.currencyCode,
    fundingSourceCode: project.fundingSourceCode,
    members: membersByProject.get(project.id) ?? [],
  }));
}
