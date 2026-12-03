import { Injectable, inject } from "@angular/core";
import { publicationDisplay } from "@app/public/components/publication-display";
import type { ListedPublication } from "@app/public/components/publication-entry.component";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";
import type { LookupData, PublicMember, PublicMemberProfile } from "@gmcan/contracts/public";
import { PublicMembersApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

export type ResearchLine = LookupData["researchLines"][number];

export interface MemberProfile {
  member: PublicMember;
  name: string;
  typeName: string;
  lines: ResearchLine[];
  publications: ListedPublication[];
}

/** The lines a member's projects and publications belong to, most frequent first. */
export function memberLines(
  profile: Pick<PublicMemberProfile, "projects" | "publications">,
  lines: readonly ResearchLine[],
): ResearchLine[] {
  const ids = [
    ...profile.projects.map((project) => project.researchLineId),
    ...profile.publications.flatMap((publication) => publication.researchLineIds),
  ];
  const count = (line: ResearchLine) => ids.filter((id) => id === line.id).length;
  return lines.filter((line) => count(line) > 0).toSorted((a, b) => count(b) - count(a));
}

@Injectable({ providedIn: "root" })
export class MemberProfileDataService {
  private readonly api = inject(ApiClient);
  private readonly lookup = inject(LookupService);
  private readonly session = inject(SessionService);

  async load(slug: string): Promise<MemberProfile> {
    const profile = await firstValueFrom(this.api.call(PublicMembersApi.endpoints.get, { params: { slug } }));
    const { member } = profile;
    const type = this.lookup.memberTypes().find((memberType) => memberType.code === member.memberTypeCode);
    const display = publicationDisplay(this.lookup, this.session.siteLanguage);
    const newest = profile.publications.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    return {
      member,
      name: this.lookup.memberName(member),
      typeName: type?.nameSingular ?? "",
      lines: memberLines(profile, this.lookup.researchLines()),
      publications: newest.map(display),
    };
  }
}
