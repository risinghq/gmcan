import { Injectable, inject } from "@angular/core";
import { AdminDashboardApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

@Injectable({ providedIn: "root" })
export class DashboardService {
  private api = inject(ApiClient);

  getSummary() {
    return this.api.call(AdminDashboardApi.endpoints.summary);
  }
}
