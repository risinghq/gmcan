import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { DashboardSummary } from "@gmcan/contracts/admin";
import { Observable } from "rxjs";

import { GLOBAL } from "./global";

@Injectable({ providedIn: "root" })
export class DashboardService {
  private http = inject(HttpClient);

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(GLOBAL.admin("dashboard/summary"));
  }
}
