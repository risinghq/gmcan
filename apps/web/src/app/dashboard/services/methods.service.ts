import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { MethodWrite } from "@gmcan/contracts/admin";
import { AdminMethodsApi } from "@gmcan/contracts/routes";

@Injectable({ providedIn: "root" })
export class MethodsService {
  private api = inject(ApiClient);

  listAdmin() {
    return this.api.call(AdminMethodsApi.endpoints.list);
  }

  get(id: number) {
    return this.api.call(AdminMethodsApi.endpoints.get, { params: { id } });
  }

  create(body: MethodWrite & { groupId: number }) {
    return this.api.call(AdminMethodsApi.endpoints.create, { body });
  }

  update(id: number, body: MethodWrite) {
    return this.api.call(AdminMethodsApi.endpoints.update, { params: { id }, body });
  }

  delete(id: number) {
    return this.api.call(AdminMethodsApi.endpoints.remove, { params: { id } });
  }
}
