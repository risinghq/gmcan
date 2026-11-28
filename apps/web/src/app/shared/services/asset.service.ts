import { Injectable, inject } from "@angular/core";
import type { AssetTarget } from "@gmcan/contracts/admin";
import { AdminAssetsApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

@Injectable({ providedIn: "root" })
export class AssetService {
  private api = inject(ApiClient);

  /** The previous asset in the slot stays as an older version. */
  put(target: AssetTarget, file: File) {
    return this.api.call(AdminAssetsApi.endpoints.upload, { body: target, file });
  }
}
