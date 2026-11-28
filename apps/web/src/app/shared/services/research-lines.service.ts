import { Injectable, inject } from "@angular/core";
import type { ResearchLineWrite } from "@gmcan/contracts/admin";
import { AdminResearchLinesApi, PublicResearchLinesApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

@Injectable({ providedIn: "root" })
export class ResearchLinesService {
  private api = inject(ApiClient);

  list() {
    return this.api.call(PublicResearchLinesApi.endpoints.list);
  }

  listAdmin() {
    return this.api.call(AdminResearchLinesApi.endpoints.list);
  }

  get(id: number) {
    return this.api.call(AdminResearchLinesApi.endpoints.get, { params: { id } });
  }

  create(body: ResearchLineWrite & { groupId: number }) {
    return this.api.call(AdminResearchLinesApi.endpoints.create, { body });
  }

  update(id: number, body: ResearchLineWrite) {
    return this.api.call(AdminResearchLinesApi.endpoints.update, { params: { id }, body });
  }

  delete(id: number) {
    return this.api.call(AdminResearchLinesApi.endpoints.remove, { params: { id } });
  }
}
