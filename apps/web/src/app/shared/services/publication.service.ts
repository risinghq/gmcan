import { Injectable, inject } from "@angular/core";
import type { AdminPublicationListQuery, PublicationWrite } from "@gmcan/contracts/admin";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { AdminPublicationsApi, PublicPublicationsApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

export interface PublicationFilters {
  kindCode?: PublicationKindCode;
  event?: number;
  journal?: number;
  university?: number;
}

@Injectable({ providedIn: "root" })
export class PublicationService {
  private api = inject(ApiClient);

  listPublications(query?: PublicationFilters) {
    return this.api.call(PublicPublicationsApi.endpoints.list, { query });
  }

  listAdminPublications(query?: AdminPublicationListQuery) {
    return this.api.call(AdminPublicationsApi.endpoints.list, { query });
  }

  getAdminPublication(id: number) {
    return this.api.call(AdminPublicationsApi.endpoints.get, { params: { id } });
  }

  createPublication(body: PublicationWrite, file: File | null) {
    return this.api.call(AdminPublicationsApi.endpoints.create, { body, file });
  }

  updatePublication(id: number, body: PublicationWrite, file: File | null) {
    return this.api.call(AdminPublicationsApi.endpoints.update, { params: { id }, body, file });
  }

  deletePublication(id: number) {
    return this.api.call(AdminPublicationsApi.endpoints.remove, { params: { id } });
  }
}
