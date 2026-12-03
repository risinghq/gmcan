import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { ResearchLineWrite } from "@gmcan/contracts/admin";
import { AdminResearchLinesApi } from "@gmcan/contracts/routes";

@Injectable({ providedIn: "root" })
export class ResearchLinesService {
  private api = inject(ApiClient);

  listAdmin() {
    return this.api.call(AdminResearchLinesApi.endpoints.list);
  }

  get(id: number) {
    return this.api.call(AdminResearchLinesApi.endpoints.get, { params: { id } });
  }

  create(body: ResearchLineWrite & { groupId: number }, file: File | null) {
    return this.api.call(AdminResearchLinesApi.endpoints.create, { body, file });
  }

  update(id: number, body: ResearchLineWrite, file: File | null) {
    return this.api.call(AdminResearchLinesApi.endpoints.update, { params: { id }, body, file });
  }

  delete(id: number) {
    return this.api.call(AdminResearchLinesApi.endpoints.remove, { params: { id } });
  }
}
