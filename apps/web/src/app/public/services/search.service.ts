import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import { PublicSearchApi } from "@gmcan/contracts/routes";

@Injectable({ providedIn: "root" })
export class SearchService {
  private api = inject(ApiClient);

  search(q: string, types?: ("publications" | "members" | "news" | "projects")[]) {
    return this.api.call(PublicSearchApi.endpoints.get, {
      query: { q, types: types?.length ? types.join(",") : undefined },
    });
  }
}
