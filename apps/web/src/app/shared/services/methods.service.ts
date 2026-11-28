import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { AdminMethod, MethodTranslation, Translations } from "@gmcan/contracts/admin";
import type { Created, OkStatus, PublicGroupTopic } from "@gmcan/contracts/public";
import { Observable } from "rxjs";

import { GLOBAL } from "./global";

export interface MethodWrite {
  translations: Translations<MethodTranslation>;
}

@Injectable({ providedIn: "root" })
export class MethodsService {
  private http = inject(HttpClient);

  list(): Observable<PublicGroupTopic[]> {
    return this.http.get<PublicGroupTopic[]>(GLOBAL.api("methods"));
  }

  listAdmin(): Observable<AdminMethod[]> {
    return this.http.get<AdminMethod[]>(GLOBAL.admin("methods"));
  }

  get(id: number): Observable<AdminMethod> {
    return this.http.get<AdminMethod>(GLOBAL.admin(`methods/${id}`));
  }

  create(body: MethodWrite & { groupId: number }): Observable<Created> {
    return this.http.post<Created>(GLOBAL.admin("methods"), body);
  }

  update(id: number, body: MethodWrite): Observable<OkStatus> {
    return this.http.put<OkStatus>(GLOBAL.admin(`methods/${id}`), body);
  }

  delete(id: number): Observable<OkStatus> {
    return this.http.delete<OkStatus>(GLOBAL.admin(`methods/${id}`));
  }
}
