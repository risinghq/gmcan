import { Injectable, inject } from "@angular/core";
import { publicationDisplay } from "@app/public/components/publication-display";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";
import { PublicResearchApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { publicationRow } from "./publication-row";
import type { ResearchViewModel } from "./types";

@Injectable({ providedIn: "root" })
export class ResearchDataService {
  private readonly api = inject(ApiClient);
  private readonly lookup = inject(LookupService);
  private readonly session = inject(SessionService);

  async load(): Promise<ResearchViewModel> {
    const { lines, methods } = await firstValueFrom(this.api.call(PublicResearchApi.endpoints.get));
    const display = publicationDisplay(this.lookup, this.session.siteLanguage);

    return {
      lines: lines.map((line) =>
        Object.assign({}, line, {
          publications: line.publications.map((publication) => publicationRow(display(publication))),
        }),
      ),
      methods,
    };
  }
}
