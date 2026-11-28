import { inject } from "@angular/core";
import type { ResolveFn } from "@angular/router";
import { slugParam } from "@app/shared/routing/slug-param";
import { MemberService } from "@app/shared/services/member.service";
import type { PublicMemberProfile } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

export const detailMemberResolver: ResolveFn<PublicMemberProfile> = (route) =>
  firstValueFrom(inject(MemberService).getMemberProfile(slugParam(route)));
