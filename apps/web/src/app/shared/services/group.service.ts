import { Injectable, inject } from "@angular/core";
import type { AboutWrite, AssetSlot, EquipmentFields, GroupWrite, SoftwareWrite } from "@gmcan/contracts/admin";
import type { PublicGroup } from "@gmcan/contracts/public";
import { AdminEquipmentApi, AdminGroupApi, AdminSoftwareApi, PublicGroupApi } from "@gmcan/contracts/routes";
import { Observable, MonoTypeOperatorFunction, shareReplay, tap } from "rxjs";

import { ApiClient } from "./api-client";
import { AssetService } from "./asset.service";

@Injectable({ providedIn: "root" })
export class GroupService {
  private api = inject(ApiClient);
  private assets = inject(AssetService);
  private group?: Observable<PublicGroup>;

  /** Every component asks for the group, so one request serves them all until an admin edit. */
  getGroup() {
    this.group ??= this.api.call(PublicGroupApi.endpoints.get).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.group;
  }

  private dropsGroup<T>(): MonoTypeOperatorFunction<T> {
    return tap(() => (this.group = undefined));
  }

  listPublicAbout(id: number) {
    return this.api.call(PublicGroupApi.endpoints.about, { params: { id } });
  }

  listPublicSoftware(groupId: number) {
    return this.api.call(PublicGroupApi.endpoints.software, { params: { groupId } });
  }

  listPublicEquipment(groupId: number) {
    return this.api.call(PublicGroupApi.endpoints.equipment, { params: { groupId } });
  }

  listGroups() {
    return this.api.call(AdminGroupApi.endpoints.list);
  }

  updateGroup(id: number, body: GroupWrite) {
    return this.api.call(AdminGroupApi.endpoints.update, { params: { id }, body }).pipe(this.dropsGroup());
  }

  uploadAsset(id: number, slot: AssetSlot<"research_group">, file: File) {
    return this.assets.put({ ownerType: "research_group", ownerId: id, slot }, file).pipe(this.dropsGroup());
  }

  listAdminAbout(id: number) {
    return this.api.call(AdminGroupApi.endpoints.about, { params: { id } });
  }

  updateAbout(id: number, body: AboutWrite, file: File | null) {
    return this.api.call(AdminGroupApi.endpoints.updateAbout, { params: { id }, body, file });
  }

  listSoftware(groupId: number) {
    return this.api.call(AdminGroupApi.endpoints.software, { params: { groupId } });
  }

  getSoftwareItem(id: number) {
    return this.api.call(AdminSoftwareApi.endpoints.get, { params: { id } });
  }

  createSoftware(body: SoftwareWrite & { groupId: number }) {
    return this.api.call(AdminSoftwareApi.endpoints.create, { body });
  }

  updateSoftware(id: number, body: SoftwareWrite) {
    return this.api.call(AdminSoftwareApi.endpoints.update, { params: { id }, body });
  }

  deleteSoftware(id: number) {
    return this.api.call(AdminSoftwareApi.endpoints.remove, { params: { id } });
  }

  listEquipment(groupId: number) {
    return this.api.call(AdminGroupApi.endpoints.equipment, { params: { groupId } });
  }

  getEquipment(id: number) {
    return this.api.call(AdminEquipmentApi.endpoints.get, { params: { id } });
  }

  createEquipment(body: EquipmentFields & { groupId: number }) {
    return this.api.call(AdminEquipmentApi.endpoints.create, { body });
  }

  updateEquipment(id: number, body: EquipmentFields) {
    return this.api.call(AdminEquipmentApi.endpoints.update, { params: { id }, body });
  }

  deleteEquipment(id: number) {
    return this.api.call(AdminEquipmentApi.endpoints.remove, { params: { id } });
  }
}
