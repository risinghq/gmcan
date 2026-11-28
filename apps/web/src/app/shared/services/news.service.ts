import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { AdminNews, NewsWrite } from "@gmcan/contracts/admin";
import type { AdminNewsListQuery, AdminNewsListResponse } from "@gmcan/contracts/admin";
import type {
  Created,
  OkStatus,
  PublicNewsDetail,
  PublicNewsListQueryInput,
  PublicNewsListResponse,
} from "@gmcan/contracts/public";
import { Observable } from "rxjs";

import { GLOBAL } from "./global";

/** Query parameters without the unset ones: HttpClient would send an undefined value as the text "undefined". */
function definedParams(query: object): Record<string, string | number | boolean> {
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== null));
}

@Injectable({ providedIn: "root" })
export class NewsService {
  private http = inject(HttpClient);

  listNews(query: PublicNewsListQueryInput = {}): Observable<PublicNewsListResponse> {
    return this.http.get<PublicNewsListResponse>(GLOBAL.api("news"), { params: definedParams(query) });
  }

  getNews(slug: string): Observable<PublicNewsDetail> {
    return this.http.get<PublicNewsDetail>(GLOBAL.api(`news/${slug}`));
  }

  listAdminNews(query: AdminNewsListQuery): Observable<AdminNewsListResponse> {
    return this.http.get<AdminNewsListResponse>(GLOBAL.admin("news"), { params: definedParams(query) });
  }

  getAdminNews(id: number): Observable<AdminNews> {
    return this.http.get<AdminNews>(GLOBAL.admin(`news/${id}`));
  }

  createNews(data: NewsWrite): Observable<Created> {
    return this.http.post<Created>(GLOBAL.admin("news"), data);
  }

  updateNews(id: number, data: NewsWrite): Observable<OkStatus> {
    return this.http.put<OkStatus>(GLOBAL.admin(`news/${id}`), data);
  }

  deleteNews(id: number): Observable<OkStatus> {
    return this.http.delete<OkStatus>(GLOBAL.admin(`news/${id}`));
  }
}
