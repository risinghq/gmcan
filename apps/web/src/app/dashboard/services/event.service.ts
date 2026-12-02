import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { EventWrite } from "@gmcan/contracts/admin";
import { AdminEventsApi, PublicEventsApi } from "@gmcan/contracts/routes";

@Injectable({ providedIn: "root" })
export class EventService {
  private api = inject(ApiClient);

  list() {
    return this.api.call(PublicEventsApi.endpoints.list);
  }

  listAdmin() {
    return this.api.call(AdminEventsApi.endpoints.list);
  }

  get(id: number) {
    return this.api.call(AdminEventsApi.endpoints.get, { params: { id } });
  }

  create(body: EventWrite) {
    return this.api.call(AdminEventsApi.endpoints.create, { body });
  }

  update(id: number, body: EventWrite) {
    return this.api.call(AdminEventsApi.endpoints.update, { params: { id }, body });
  }

  delete(id: number) {
    return this.api.call(AdminEventsApi.endpoints.remove, { params: { id } });
  }
}
