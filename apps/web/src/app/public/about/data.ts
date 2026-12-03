import { Injectable, inject } from "@angular/core";
import { RouteDataError } from "@app/shared/errors/app-error";
import { ApiClient } from "@app/shared/services/api-client";
import { GroupService } from "@app/shared/services/group.service";
import type { AboutContent, PublicEquipment, PublicGroup, PublicSoftware } from "@gmcan/contracts/public";
import { PublicGroupApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

export type AboutView = AboutContent & { photo: string | null; email: string };
export type FacilitiesData = { group: PublicGroup; equipment: PublicEquipment[]; software: PublicSoftware[] };

function failInvariant(message: string, details?: unknown): never {
  throw new RouteDataError({ code: "invariant_violation", message, details });
}

@Injectable({ providedIn: "root" })
export class AboutDataService {
  private readonly groupService = inject(GroupService);
  private readonly api = inject(ApiClient);

  private async getGroup(): Promise<PublicGroup> {
    return firstValueFrom(this.groupService.getGroup());
  }

  async getAbout(): Promise<AboutView> {
    const group = await this.getGroup();
    const items = await firstValueFrom(this.api.call(PublicGroupApi.endpoints.about, { params: { id: group.id } }));
    const about = items[0];
    if (!about) failInvariant("About section is required");
    return { ...about, photo: about.asset, email: group.email };
  }

  async getFacilities(): Promise<FacilitiesData> {
    const group = await this.getGroup();
    const [equipment, software] = await Promise.all([
      firstValueFrom(this.api.call(PublicGroupApi.endpoints.equipment, { params: { groupId: group.id } })),
      firstValueFrom(this.api.call(PublicGroupApi.endpoints.software, { params: { groupId: group.id } })),
    ]);
    return { group, equipment, software };
  }
}
