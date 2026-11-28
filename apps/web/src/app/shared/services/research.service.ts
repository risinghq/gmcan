import { Injectable, inject } from "@angular/core";
import { PublicResearchApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

@Injectable({ providedIn: "root" })
export class ResearchService {
  private api = inject(ApiClient);

  get() {
    return this.api.call(PublicResearchApi.endpoints.get);
  }
}
