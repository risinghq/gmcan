import { Injectable, inject } from "@angular/core";
import { publicationDisplay } from "@app/public/components/publication-display";
import { ApiClient } from "@app/shared/services/api-client";
import { GroupService } from "@app/shared/services/group.service";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";
import { PublicHomeApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { homeCounters } from "./counters";
import { homeNewsItem } from "./news-item";
import { projectCard, publicationCard } from "./recent-work";
import type { HomeViewModel } from "./types";

@Injectable({ providedIn: "root" })
export class HomeDataService {
  private readonly api = inject(ApiClient);
  private readonly groupService = inject(GroupService);
  private readonly lookup = inject(LookupService);
  private readonly session = inject(SessionService);

  async load(): Promise<HomeViewModel> {
    const [group, home] = await Promise.all([
      firstValueFrom(this.groupService.getGroup()),
      firstValueFrom(this.api.call(PublicHomeApi.endpoints.get)),
    ]);
    const language = this.session.language();
    const display = publicationDisplay(this.lookup, language.locale);
    const publicationTotal = Object.values(home.publicationCounts).reduce((sum, count) => sum + count, 0);

    return {
      summary: group.summary,
      counters: homeCounters(home, language),
      researchLines: home.researchLines.slice(0, 3),
      methods: home.methods,
      recentWork: [
        ...home.ongoingProjects.map((project) => projectCard(project, language)),
        ...home.publications.map((publication) => publicationCard(display(publication), language)),
      ],
      publicationTotal,
      groupPhoto: home.groupPhoto,
      groupEmail: group.email,
      news: home.news.map((item) => homeNewsItem(item, language.locale)),
      newsTotal: home.newsCount,
    };
  }
}
