import { Injectable, inject } from "@angular/core";
import { publicationDisplay } from "@app/public/components/publication-display";
import type { ListedPublication } from "@app/public/components/publication-entry.component";
import { GroupService } from "@app/shared/services/group.service";
import { LookupService } from "@app/shared/services/lookup.service";
import { PublicationService } from "@app/shared/services/publication.service";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicPublicationWithAuthors } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

export type PublicationListing = ListedPublication & PublicPublicationWithAuthors;

export interface PublicationsData {
  publications: PublicationListing[];
  intro: string;
}

@Injectable({ providedIn: "root" })
export class PublicationsDataService {
  private readonly publicationService = inject(PublicationService);
  private readonly groupService = inject(GroupService);
  private readonly lookup = inject(LookupService);
  private readonly session = inject(SessionService);

  async load(): Promise<PublicationsData> {
    const [publications, group] = await Promise.all([
      firstValueFrom(this.publicationService.listPublications()),
      firstValueFrom(this.groupService.getGroup()),
    ]);

    const display = publicationDisplay(this.lookup, this.session.language().locale);
    const newest = publications.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    return { publications: newest.map(display), intro: group.publicationsSection ?? "" };
  }
}
