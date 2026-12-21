import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import { GroupService } from "@app/shared/services/group.service";
import type { PublicProject } from "@gmcan/contracts/public";
import { PublicProjectsApi } from "@gmcan/contracts/routes";
import { matchesQuery } from "@gmcan/contracts/text";
import { firstValueFrom } from "rxjs";

import type { ProjectStatus } from "./status";

export interface ProjectsData {
  lead: string;
  projects: Record<ProjectStatus, PublicProject[]>;
}

export function splitProjects(projects: PublicProject[]): Record<ProjectStatus, PublicProject[]> {
  const latest = (key: "startDate" | "endDate") =>
    projects.toSorted((a, b) => (b[key] ?? "").localeCompare(a[key] ?? ""));
  return {
    active: latest("startDate").filter((project) => !project.endDate),
    finished: latest("endDate").filter((project) => !!project.endDate),
  };
}

/** The projects whose title, code, summary, line, funding or team matches every word of the query. */
export function searchProjects(projects: readonly PublicProject[], q: string): PublicProject[] {
  return projects.filter((project) =>
    matchesQuery(q, [
      project.title,
      project.code,
      project.description,
      project.researchLine,
      project.fundingSource,
      ...project.members.map((member) => member.name),
    ]),
  );
}

@Injectable({ providedIn: "root" })
export class ProjectsDataService {
  private readonly api = inject(ApiClient);
  private readonly groupService = inject(GroupService);

  async load(): Promise<ProjectsData> {
    const [projects, group] = await Promise.all([
      firstValueFrom(this.api.call(PublicProjectsApi.endpoints.list)),
      firstValueFrom(this.groupService.getGroup()),
    ]);
    return { lead: group.projectsSection, projects: splitProjects(projects) };
  }
}
