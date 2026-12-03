import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { GlobalSearchResults } from "@gmcan/contracts/public";
import { PublicSearchApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

const NO_RESULTS: GlobalSearchResults = { publications: [], projects: [], members: [], news: [] };

@Injectable({ providedIn: "root" })
export class SearchPageService {
  private readonly api = inject(ApiClient);

  async load(query: string): Promise<GlobalSearchResults> {
    const q = query.trim();
    return q ? firstValueFrom(this.api.call(PublicSearchApi.endpoints.get, { query: { q } })) : NO_RESULTS;
  }
}
