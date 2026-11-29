import { Injectable, inject } from "@angular/core";
import { LookupService } from "@app/shared/services/lookup.service";
import { MemberService } from "@app/shared/services/member.service";
import type { LookupData, PublicMember } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

export type MemberGroup = { code: string; name: string; members: PublicMember[] };

export function groupMembers(members: readonly PublicMember[], types: LookupData["memberTypes"]): MemberGroup[] {
  return types
    .map((type) => ({
      code: type.code,
      name: type.name,
      members: members.filter((member) => member.memberTypeCode === type.code),
    }))
    .filter((group) => group.members.length > 0);
}

@Injectable({ providedIn: "root" })
export class MembersDataService {
  private readonly memberService = inject(MemberService);
  private readonly lookup = inject(LookupService);

  async load(): Promise<MemberGroup[]> {
    const members = await firstValueFrom(this.memberService.listMembers());
    return groupMembers(members, this.lookup.memberTypes());
  }
}
