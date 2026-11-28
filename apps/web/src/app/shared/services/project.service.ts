import { Injectable, inject } from "@angular/core";
import type { ProjectWrite } from "@gmcan/contracts/admin";
import { AdminProjectsApi, PublicProjectsApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

@Injectable({ providedIn: "root" })
export class ProjectService {
  private api = inject(ApiClient);

  listProjects() {
    return this.api.call(PublicProjectsApi.endpoints.list);
  }

  listAdminProjects() {
    return this.api.call(AdminProjectsApi.endpoints.list);
  }

  getAdminProject(id: number) {
    return this.api.call(AdminProjectsApi.endpoints.get, { params: { id } });
  }

  createProject(body: ProjectWrite) {
    return this.api.call(AdminProjectsApi.endpoints.create, { body });
  }

  updateProject(id: number, body: ProjectWrite) {
    return this.api.call(AdminProjectsApi.endpoints.update, { params: { id }, body });
  }

  deleteProject(id: number) {
    return this.api.call(AdminProjectsApi.endpoints.remove, { params: { id } });
  }
}
