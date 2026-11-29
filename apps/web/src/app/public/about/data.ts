import { Injectable, inject } from "@angular/core";
import { RouteDataError } from "@app/shared/errors/app-error";
import { GroupService } from "@app/shared/services/group.service";
import type { AboutContent, PublicEquipment, PublicGroup, PublicSoftware } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

export type AboutView = AboutContent & { photo: string | null; email: string };
export type FacilitiesData = { group: PublicGroup; equipment: PublicEquipment[]; software: PublicSoftware[] };

function failInvariant(message: string, details?: unknown): never {
  throw new RouteDataError({ code: "invariant_violation", message, details });
}

@Injectable({ providedIn: "root" })
export class AboutDataService {
  private readonly groupService = inject(GroupService);

  private async getGroup(): Promise<PublicGroup> {
    return firstValueFrom(this.groupService.getGroup());
  }

  async getAbout(): Promise<AboutView> {
    const group = await this.getGroup();
    const items = await firstValueFrom(this.groupService.listPublicAbout(group.id));
    const about = items[0];
    if (!about) failInvariant("About section is required");
    return { ...about, photo: about.asset, email: group.email };
  }

  async getFacilities(): Promise<FacilitiesData> {
    const group = await this.getGroup();
    const [equipment, software] = await Promise.all([
      firstValueFrom(this.groupService.listPublicEquipment(group.id)),
      firstValueFrom(this.groupService.listPublicSoftware(group.id)),
    ]);
    return { group, equipment, software };
  }
}
