import { Injectable, inject } from "@angular/core";
import { RouteDataError } from "@app/shared/errors/app-error";
import { GroupService } from "@app/shared/services/group.service";
import type { PublicAbout, PublicEquipment, PublicGroup, PublicSoftware } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

export type FacilitiesData = { group: PublicGroup; equipment: PublicEquipment[]; software: PublicSoftware[] };

function failInvariant(message: string, details?: unknown): never {
  throw new RouteDataError({ code: "invariant_violation", message, details });
}

@Injectable({ providedIn: "root" })
export class AboutDataService {
  private readonly groupService = inject(GroupService);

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
}
