import { Injectable, inject } from "@angular/core";
import type { MemberCreate, MemberProfileWrite, MemberWrite } from "@gmcan/contracts/admin";
import type { MemberTypeCode } from "@gmcan/contracts/public";
import { AdminAccountApi, AdminMembersApi, PublicMembersApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

@Injectable({ providedIn: "root" })
export class MemberService {
  private api = inject(ApiClient);

  listMembers() {
    return this.api.call(PublicMembersApi.endpoints.list);
  }

  getMemberProfile(slug: string) {
    return this.api.call(PublicMembersApi.endpoints.get, { params: { slug } });
  }

  listAdminMembers(query?: { isActive?: number; memberTypeCode?: MemberTypeCode }) {
    return this.api.call(AdminMembersApi.endpoints.list, { query });
  }

  getAdminMember(id: number) {
    return this.api.call(AdminMembersApi.endpoints.get, { params: { id } });
  }

  createMember(body: MemberCreate, file: File | null) {
    return this.api.call(AdminMembersApi.endpoints.create, { body, file });
  }

  updateMember(id: number, body: MemberWrite, file: File | null) {
    return this.api.call(AdminMembersApi.endpoints.update, { params: { id }, body, file });
  }

  deleteMember(id: number) {
    return this.api.call(AdminMembersApi.endpoints.remove, { params: { id } });
  }

  getOwnProfile() {
    return this.api.call(AdminAccountApi.endpoints.profile);
  }

  updateOwnProfile(body: MemberProfileWrite) {
    return this.api.call(AdminAccountApi.endpoints.updateProfile, { body });
  }

  uploadOwnPhoto(file: File) {
    return this.api.call(AdminAccountApi.endpoints.uploadPhoto, { file });
  }

  searchAuthors(q: string) {
    return this.api.call(AdminMembersApi.endpoints.searchAuthors, { query: { q } });
  }

  verifyEmail(email: string) {
    return this.api.call(AdminMembersApi.endpoints.emailExists, { query: { email } });
  }

  getMemberPublishability(id: number) {
    return this.api.call(AdminMembersApi.endpoints.publishability, { params: { id } });
  }

  getOwnPublishability() {
    return this.api.call(AdminAccountApi.endpoints.publishability);
  }
}
