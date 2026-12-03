import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { PublicNewsListResponse } from "@gmcan/contracts/public";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import { type Observable, shareReplay } from "rxjs";

export const LATEST_NEWS = 5;

/** Pages that show the news aside share one request. */
@Injectable({ providedIn: "root" })
export class LatestNewsService {
  private readonly api = inject(ApiClient);
  private latest?: Observable<PublicNewsListResponse>;

  load(): Observable<PublicNewsListResponse> {
    this.latest ??= this.api
      .call(PublicNewsApi.endpoints.list, {
        // One more than shown, so an article page can leave itself out.
        query: { sortBy: "publishedAt", sortOrder: "desc", page: 1, pageSize: LATEST_NEWS + 1 },
      })
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.latest;
  }
}
