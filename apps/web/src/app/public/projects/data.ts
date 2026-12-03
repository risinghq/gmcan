import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import { GroupService } from "@app/shared/services/group.service";
import type { PublicProject } from "@gmcan/contracts/public";
import { PublicProjectsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import type { ProjectStatus } from "./status";

export interface ProjectsData {
  lead: string;
  projects: Record<ProjectStatus, PublicProject[]>;
}

export function splitProjects(projects: PublicProject[]): Record<ProjectStatus, PublicProject[]> {
  const newest = projects.toSorted((a, b) => b.startDate.localeCompare(a.startDate));
  return {
    active: newest.filter((project) => !project.endDate),
    finished: newest.filter((project) => !!project.endDate),
  };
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
