import { Injectable, inject } from "@angular/core";
import { publicationDisplay } from "@app/public/components/publication-display";
import type { ListedPublication } from "@app/public/components/publication-entry.component";
import { ApiClient } from "@app/shared/services/api-client";
import { GroupService } from "@app/shared/services/group.service";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicPublicationWithAuthors } from "@gmcan/contracts/public";
import { PublicPublicationsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

export type PublicationListing = ListedPublication & PublicPublicationWithAuthors;

export interface PublicationsData {
  publications: PublicationListing[];
  intro: string;
}

@Injectable({ providedIn: "root" })
export class PublicationsDataService {
  private readonly api = inject(ApiClient);
  private readonly groupService = inject(GroupService);
  private readonly lookup = inject(LookupService);
  private readonly session = inject(SessionService);

  async load(): Promise<PublicationsData> {
    const [publications, group] = await Promise.all([
      firstValueFrom(this.api.call(PublicPublicationsApi.endpoints.list)),
      firstValueFrom(this.groupService.getGroup()),
    ]);

    const display = publicationDisplay(this.lookup, this.session.siteLanguage);
    const newest = publications.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    return { publications: newest.map(display), intro: group.publicationsSection ?? "" };
  }
}
