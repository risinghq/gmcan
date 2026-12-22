import { type Paged, pageNumber, paginate } from "@app/shared/utils/paginate";
import type { PublicProject } from "@gmcan/contracts/public";
import { matchesQuery } from "@gmcan/contracts/text";

export const PROJECT_STATUSES = ["active", "finished"] as const;
export const PAGE_SIZE = 5;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface ProjectsQuery {
  status: ProjectStatus;
  q: string;
  page: number;
}

export interface ProjectsView extends Paged<PublicProject> {
  counts: Record<ProjectStatus, number>;
  /** The statuses some project has, searched or not, and the chosen one. */
  statuses: ProjectStatus[];
}

export function readQuery(raw: { status?: string; q?: string; page?: string }): ProjectsQuery {
  return {
    status: raw.status === "finished" ? "finished" : "active",
    q: raw.q?.trim() ?? "",
    page: pageNumber(raw.page),
  };
}

const searched = (project: PublicProject) => [
  project.title,
  project.code,
  project.description,
  project.researchLine,
  project.fundingSource,
  ...project.members.map((member) => member.name),
];

const statusOf = (project: PublicProject): ProjectStatus => (project.endDate ? "finished" : "active");

/** Ongoing projects run from the latest start, finished ones from the latest end. */
export function selectProjects(projects: readonly PublicProject[], query: ProjectsQuery): ProjectsView {
  const found = projects.filter((project) => matchesQuery(query.q, searched(project)));
  const latest = (key: "startDate" | "endDate") => found.toSorted((a, b) => (b[key] ?? "").localeCompare(a[key] ?? ""));
  const lists = {
    active: latest("startDate").filter((project) => statusOf(project) === "active"),
    finished: latest("endDate").filter((project) => statusOf(project) === "finished"),
  };
  return {
    ...paginate(lists[query.status], query.page, PAGE_SIZE),
    counts: { active: lists.active.length, finished: lists.finished.length },
    statuses: PROJECT_STATUSES.filter(
      (status) => status === query.status || projects.some((project) => statusOf(project) === status),
    ),
  };
}
