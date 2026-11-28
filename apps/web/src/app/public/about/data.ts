import { Injectable, inject } from "@angular/core";
import { RouteDataError } from "@app/shared/errors/app-error";
import { GroupService } from "@app/shared/services/group.service";
import { MethodsService } from "@app/shared/services/methods.service";
import { ProjectService } from "@app/shared/services/project.service";
import { ResearchLinesService } from "@app/shared/services/research-lines.service";
import type {
  PublicAbout,
  PublicEquipment,
  PublicGroup,
  PublicGroupTopic,
  PublicProject,
  PublicSoftware,
} from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

export type FacilitiesData = { group: PublicGroup; equipment: PublicEquipment[]; software: PublicSoftware[] };

export interface ResearchLineDisplay extends PublicGroupTopic {
  description: string;
  proyectos: PublicProject[];
}

function failInvariant(message: string, details?: unknown): never {
  throw new RouteDataError({ code: "invariant_violation", message, details });
}

function toResearchLineDisplay(line: PublicGroupTopic, proyectos: PublicProject[]): ResearchLineDisplay {
  return { ...line, description: line.description ?? "", proyectos };
}

@Injectable({ providedIn: "root" })
export class AboutDataService {
  private readonly groupService = inject(GroupService);
  private readonly methodsService = inject(MethodsService);
  private readonly researchLinesService = inject(ResearchLinesService);
  private readonly projectService = inject(ProjectService);

  async getGroup(): Promise<PublicGroup> {
    return firstValueFrom(this.groupService.getGroup());
  }

  async getAbout(): Promise<PublicAbout> {
    const group = await this.getGroup();
    const items = await firstValueFrom(this.groupService.listPublicAbout(group.id));
    const about = items[0];
    if (!about) failInvariant("About section is required");
    if (!about.asset) failInvariant("About asset is required", { aboutId: about.id });
    return about;
  }

  async getFacilities(): Promise<FacilitiesData> {
    const group = await this.getGroup();
    if (!group.assets.facilities) failInvariant("Facilities asset is required", { groupId: group.id });
    const [equipment, software] = await Promise.all([
      firstValueFrom(this.groupService.listPublicEquipment(group.id)),
      firstValueFrom(this.groupService.listPublicSoftware(group.id)),
    ]);
    return { group, equipment, software };
  }

  async getMethods(): Promise<PublicGroupTopic[]> {
    return firstValueFrom(this.methodsService.list());
  }

  async getLines(): Promise<ResearchLineDisplay[]> {
    const [lineas, projects] = await Promise.all([
      firstValueFrom(this.researchLinesService.list()),
      firstValueFrom(this.projectService.listProjects()),
    ]);
    const lines = lineas.map((line) =>
      toResearchLineDisplay(
        line,
        projects.filter((p) => p.researchLineId === line.id && !p.endDate),
      ),
    );

    for (const line of lines) {
      if (!line.asset) failInvariant("Research line asset is required", { lineId: line.id });
    }

    return lines;
  }
}
