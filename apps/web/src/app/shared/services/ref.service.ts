import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { AdminUniversity, Journal, Translations } from "@gmcan/contracts/admin";
import type { Created, OkStatus } from "@gmcan/contracts/public";
import { Observable, map } from "rxjs";

import { primaryName } from "../forms/locale-form";
import { GLOBAL } from "./global";

export interface UniversityItem {
  id: number;
  name: string;
}

export interface UniversityWrite {
  translations: Translations<{ name: string }>;
}

function ref(path: string): string {
  return GLOBAL.admin(`ref/${path}`);
}

@Injectable({ providedIn: "root" })
export class RefService {
  private http = inject(HttpClient);

  listJournals(): Observable<Journal[]> {
    return this.http.get<Journal[]>(ref("journal"));
  }

  getJournal(id: number): Observable<Journal> {
    return this.http.get<Journal>(ref(`journal/${id}`));
  }

  createJournal(body: { name: string }): Observable<Created> {
    return this.http.post<Created>(ref("journal"), body);
  }

  updateJournal(id: number, body: { name: string }): Observable<OkStatus> {
    return this.http.put<OkStatus>(ref(`journal/${id}`), body);
  }

  deleteJournal(id: number): Observable<OkStatus> {
    return this.http.delete<OkStatus>(ref(`journal/${id}`));
  }

  listUniversities(): Observable<UniversityItem[]> {
    return this.http
      .get<AdminUniversity[]>(ref("university"))
      .pipe(map((rows) => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) }))));
  }

  getUniversity(id: number): Observable<AdminUniversity> {
    return this.http.get<AdminUniversity>(ref(`university/${id}`));
  }

  createUniversity(body: UniversityWrite): Observable<Created> {
    return this.http.post<Created>(ref("university"), body);
  }

  updateUniversity(id: number, body: UniversityWrite): Observable<OkStatus> {
    return this.http.put<OkStatus>(ref(`university/${id}`), body);
  }

  deleteUniversity(id: number): Observable<OkStatus> {
    return this.http.delete<OkStatus>(ref(`university/${id}`));
  }
}
