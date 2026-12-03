import { Injectable, inject } from "@angular/core";
import type { AdminNewsListQuery, NewsWrite } from "@gmcan/contracts/admin";
import type { PublicNewsListQueryInput } from "@gmcan/contracts/public";
import { AdminNewsApi, PublicNewsApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

@Injectable({ providedIn: "root" })
export class NewsService {
  private api = inject(ApiClient);

  listNews(query: PublicNewsListQueryInput = {}) {
    return this.api.call(PublicNewsApi.endpoints.list, { query });
  }

  getNews(slug: string) {
    return this.api.call(PublicNewsApi.endpoints.get, { params: { slug } });
  }

  listAdminNews(query: AdminNewsListQuery) {
    return this.api.call(AdminNewsApi.endpoints.list, { query });
  }

  getAdminNews(id: number) {
    return this.api.call(AdminNewsApi.endpoints.get, { params: { id } });
  }

  createNews(body: NewsWrite, file: File | null) {
    return this.api.call(AdminNewsApi.endpoints.create, { body, file });
  }

  updateNews(id: number, body: NewsWrite, file: File | null) {
    return this.api.call(AdminNewsApi.endpoints.update, { params: { id }, body, file });
  }

  deleteNews(id: number) {
    return this.api.call(AdminNewsApi.endpoints.remove, { params: { id } });
  }
}
