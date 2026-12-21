import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import type { LookupData, PublicMember } from "@gmcan/contracts/public";
import { PublicMembersApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

export type MemberGroup = { code: string; name: string; members: PublicMember[] };

export const FORMER_GROUP = "former";

/** One group per category of current members, then the former members of every category by surname. */
export function groupMembers(members: readonly PublicMember[], types: LookupData["memberTypes"]): MemberGroup[] {
  const current = members.filter((member) => !member.former);
  const former = members
    .filter((member) => member.former)
    .toSorted((a, b) => a.lastName.localeCompare(b.lastName, "es"));
  return [
    ...types.map((type) => ({
      code: type.code,
      name: type.name,
      members: current.filter((member) => member.memberTypeCode === type.code),
    })),
    { code: FORMER_GROUP, name: $localize`Miembros antiguos`, members: former },
  ].filter((group) => group.members.length > 0);
}

@Injectable({ providedIn: "root" })
export class MembersDataService {
  private readonly api = inject(ApiClient);
  private readonly lookup = inject(LookupService);

  async load(): Promise<MemberGroup[]> {
    const members = await firstValueFrom(this.api.call(PublicMembersApi.endpoints.list));
    return groupMembers(members, this.lookup.memberTypes());
  }
}
