import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type {
  AdminMember,
  AdminMemberListItem,
  AuthorCandidate,
  MemberCreate,
  MemberProfileWrite,
  MemberPublishability,
  MemberWrite,
} from "@gmcan/contracts/admin";
import type { Created, MemberTypeCode, OkStatus, PublicMember, PublicMemberProfile } from "@gmcan/contracts/public";
import { Observable } from "rxjs";

import { GLOBAL } from "./global";

@Injectable({ providedIn: "root" })
export class MemberService {
  private http = inject(HttpClient);

  listMembers(): Observable<PublicMember[]> {
    return this.http.get<PublicMember[]>(GLOBAL.api("members"));
  }

  getMemberProfile(slug: string): Observable<PublicMemberProfile> {
    return this.http.get<PublicMemberProfile>(GLOBAL.api(`members/${slug}`));
  }

  listAdminMembers(params?: { isActive?: number; memberTypeCode?: MemberTypeCode }): Observable<AdminMemberListItem[]> {
    return this.http.get<AdminMemberListItem[]>(GLOBAL.admin("members"), {
      params: params as Record<string, string | number>,
    });
  }

  getAdminMember(id: number): Observable<AdminMember> {
    return this.http.get<AdminMember>(GLOBAL.admin(`members/${id}`));
  }

  createMember(body: MemberCreate): Observable<Created> {
    return this.http.post<Created>(GLOBAL.admin("members"), body);
  }

  updateMember(id: number, body: MemberWrite): Observable<OkStatus> {
    return this.http.put<OkStatus>(GLOBAL.admin(`members/${id}`), body);
  }

  getOwnProfile(): Observable<AdminMember> {
    return this.http.get<AdminMember>(GLOBAL.admin("account/profile"));
  }

  updateOwnProfile(body: MemberProfileWrite): Observable<OkStatus> {
    return this.http.put<OkStatus>(GLOBAL.admin("account/profile"), body);
  }

  uploadOwnPhoto(file: File): Observable<OkStatus> {
    const form = new FormData();
    form.set("file", file);
    return this.http.put<OkStatus>(GLOBAL.admin("account/profile/photo"), form);
  }

  deleteMember(id: number): Observable<OkStatus> {
    return this.http.delete<OkStatus>(GLOBAL.admin(`members/${id}`));
  }

  searchAuthors(q: string): Observable<AuthorCandidate[]> {
    return this.http.get<AuthorCandidate[]>(GLOBAL.admin("members/authors/search"), { params: { q } });
  }

  verifyEmail(email: string): Observable<{ exists: boolean }> {
    return this.http.get<{ exists: boolean }>(GLOBAL.admin("members/exists/email"), { params: { email } });
  }

  getMemberPublishability(id: number): Observable<MemberPublishability> {
    return this.http.get<MemberPublishability>(GLOBAL.admin(`members/${id}/publishability`));
  }

  getOwnPublishability(): Observable<MemberPublishability> {
    return this.http.get<MemberPublishability>(GLOBAL.admin("account/profile/publishability"));
  }
}
