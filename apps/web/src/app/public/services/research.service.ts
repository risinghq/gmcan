import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import { PublicResearchApi } from "@gmcan/contracts/routes";

@Injectable({ providedIn: "root" })
export class ResearchService {
  private api = inject(ApiClient);

  get() {
    return this.api.call(PublicResearchApi.endpoints.get);
  }
}
