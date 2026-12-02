import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminDashboardApi } from "@gmcan/contracts/routes";

@Injectable({ providedIn: "root" })
export class DashboardService {
  private api = inject(ApiClient);

  getSummary() {
    return this.api.call(AdminDashboardApi.endpoints.summary);
  }
}
