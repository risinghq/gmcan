import { Injectable, inject } from "@angular/core";
import { GroupService } from "@app/shared/services/group.service";
import { ProjectService } from "@app/shared/services/project.service";
import type { PublicProject } from "@gmcan/contracts/public";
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
  private readonly projectService = inject(ProjectService);
  private readonly groupService = inject(GroupService);

  async load(): Promise<ProjectsData> {
    const [projects, group] = await Promise.all([
      firstValueFrom(this.projectService.listProjects()),
      firstValueFrom(this.groupService.getGroup()),
    ]);
    return { lead: group.projectsSection, projects: splitProjects(projects) };
  }
}
