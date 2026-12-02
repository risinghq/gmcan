import { Injectable, inject } from "@angular/core";
import { publicationDisplay } from "@app/public/components/publication-display";
import { ResearchService } from "@app/public/services/research.service";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";
import { firstValueFrom } from "rxjs";

import { publicationRow } from "./publication-row";
import type { ResearchViewModel } from "./types";

@Injectable({ providedIn: "root" })
export class ResearchDataService {
  private readonly research = inject(ResearchService);
  private readonly lookup = inject(LookupService);
  private readonly session = inject(SessionService);

  async load(): Promise<ResearchViewModel> {
    const { lines, methods } = await firstValueFrom(this.research.get());
    const display = publicationDisplay(this.lookup, this.session.language().locale);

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
