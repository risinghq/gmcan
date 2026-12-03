import { Injectable, inject } from "@angular/core";
import type { AssetSlot, GroupWrite } from "@gmcan/contracts/admin";
import type { PublicGroup } from "@gmcan/contracts/public";
import { AdminAssetsApi, AdminGroupApi, PublicGroupApi } from "@gmcan/contracts/routes";
import { type MonoTypeOperatorFunction, type Observable, shareReplay, tap } from "rxjs";

import { ApiClient } from "./api-client";

/** Every component asks for the group, so one request serves them all until an admin edit. */
@Injectable({ providedIn: "root" })
export class GroupService {
  private api = inject(ApiClient);
  private group?: Observable<PublicGroup>;

  getGroup() {
    this.group ??= this.api.call(PublicGroupApi.endpoints.get).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.group;
  }

  updateGroup(id: number, body: GroupWrite) {
    return this.api.call(AdminGroupApi.endpoints.update, { params: { id }, body }).pipe(this.dropsGroup());
  }

  uploadAsset(id: number, slot: AssetSlot<"research_group">, file: File) {
    const target = { ownerType: "research_group" as const, ownerId: id, slot };
    return this.api.call(AdminAssetsApi.endpoints.upload, { body: target, file }).pipe(this.dropsGroup());
  }

  private dropsGroup<T>(): MonoTypeOperatorFunction<T> {
    return tap(() => (this.group = undefined));
  }
}
