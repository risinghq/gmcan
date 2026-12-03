import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { PublicNewsDetail } from "@gmcan/contracts/public";
import { PublicNewsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

@Injectable({ providedIn: "root" })
export class NewsArticleService {
  private readonly api = inject(ApiClient);

  async load(slug: string): Promise<PublicNewsDetail> {
    const item = await firstValueFrom(this.api.call(PublicNewsApi.endpoints.get, { params: { slug } }));
    if (!item) {
      throw new Error(`News ${slug} not found`);
    }

    return item;
  }
}
