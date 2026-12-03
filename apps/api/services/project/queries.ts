import type { AdminProject, AdminProjectListItem, AdminProjectMemberListItem } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";

import { db, queryInChunks, readBatch } from "../../db/client.js";
import type { ProjectStatusCode } from "../../db/schema.js";
import { byLocale } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";
import { memberFullName } from "../member/photo.js";

async function listProjectsLocalizedRows(locale: Locale, statusCode?: ProjectStatusCode, memberId?: number) {
  let query = db
    .selectFrom("project")
    .innerJoin("project_translation", (join) =>
      join.onRef("project_translation.projectId", "=", "project.id").on("project_translation.locale", "=", locale),
    )
    .leftJoin("research_line_translation", (join) =>
      join
        .onRef("research_line_translation.researchLineId", "=", "project.researchLineId")
        .on("research_line_translation.locale", "=", locale),
    )
    .innerJoin("funding_source", "funding_source.code", "project.fundingSourceCode")
    .select([
      "project.id as id",
      "project_translation.title as title",
      "project.code as code",
      "project.fundedAmountMinor as fundedAmountMinor",
      "project_translation.description as description",
      "project.statusCode as statusCode",
      "project.startDate as startDate",
      "project.endDate as endDate",
      "project.researchLineId as researchLineId",
      "project.currencyCode as currencyCode",
      "project.fundingSourceCode as fundingSourceCode",
      "project.createdAt as createdAt",
      "project.updatedAt as updatedAt",
      "research_line_translation.name as researchLine",
      "funding_source.name as fundingSource",
    ]);
  if (statusCode !== undefined) query = query.where("project.statusCode", "=", statusCode);
  if (memberId !== undefined) {
    query = query
      .innerJoin("project_member", "project_member.projectId", "project.id")
      .where("project_member.memberId", "=", memberId);
  }
  return query.execute();
}

async function listAdminProjectRows(locale: Locale, statusCode?: ProjectStatusCode, q?: string) {
  let query = db
    .selectFrom("project")
    .innerJoin("project_translation", (join) =>
      join.onRef("project_translation.projectId", "=", "project.id").on("project_translation.locale", "=", locale),
    )
    .select([
      "project.id as id",
      "project_translation.title as title",
      "project.code as code",
      "project.fundedAmountMinor as fundedAmountMinor",
      "project_translation.description as description",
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
    query = query.where((eb) =>
      eb.or([eb("project_translation.title", "like", like), eb("project.code", "like", like)]),
    );
  }

  return query.orderBy("project.startDate", "desc").execute();
}

export async function getAdminProject(id: number): Promise<AdminProject | undefined> {
  const [projects, translations, members] = await readBatch([
    db.selectFrom("project").selectAll().where("id", "=", id),
    db.selectFrom("project_translation").select(["locale", "title", "description"]).where("projectId", "=", id),
    db.selectFrom("project_member").select("memberId").where("projectId", "=", id).orderBy("createdAt"),
  ]);
  const project = projects[0];
  if (!project) return undefined;

  return {
    ...project,
    translations: byLocale(translations, (tr) => ({ title: tr.title, description: tr.description })),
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
