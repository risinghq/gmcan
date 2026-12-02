import { Injectable, inject } from "@angular/core";
import { SearchService } from "@app/public/services/search.service";
import type { GlobalSearchResults } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";

const NO_RESULTS: GlobalSearchResults = { publications: [], projects: [], members: [], news: [] };

@Injectable({ providedIn: "root" })
export class SearchPageService {
  private readonly search = inject(SearchService);

  async load(query: string): Promise<GlobalSearchResults> {
    const q = query.trim();
    return q ? firstValueFrom(this.search.search(q)) : NO_RESULTS;
  }
}
