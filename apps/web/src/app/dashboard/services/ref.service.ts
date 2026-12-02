import { Injectable, inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { JournalWrite, UniversityWrite } from "@gmcan/contracts/admin";
import { AdminJournalsApi, AdminUniversitiesApi } from "@gmcan/contracts/routes";
import { map } from "rxjs";

import { primaryName } from "../forms/locale-form";

export interface UniversityItem {
  id: number;
  name: string;
}

@Injectable({ providedIn: "root" })
export class RefService {
  private api = inject(ApiClient);

  listJournals() {
    return this.api.call(AdminJournalsApi.endpoints.list);
  }

  getJournal(id: number) {
    return this.api.call(AdminJournalsApi.endpoints.get, { params: { id } });
  }

  createJournal(body: JournalWrite) {
    return this.api.call(AdminJournalsApi.endpoints.create, { body });
  }

  updateJournal(id: number, body: JournalWrite) {
    return this.api.call(AdminJournalsApi.endpoints.update, { params: { id }, body });
  }

  deleteJournal(id: number) {
    return this.api.call(AdminJournalsApi.endpoints.remove, { params: { id } });
  }

  listUniversities() {
    return this.api
      .call(AdminUniversitiesApi.endpoints.list)
      .pipe(
        map((rows): UniversityItem[] => rows.map(({ id, translations }) => ({ id, name: primaryName(translations) }))),
      );
  }

  getUniversity(id: number) {
    return this.api.call(AdminUniversitiesApi.endpoints.get, { params: { id } });
  }

  createUniversity(body: UniversityWrite) {
    return this.api.call(AdminUniversitiesApi.endpoints.create, { body });
  }

  updateUniversity(id: number, body: UniversityWrite) {
    return this.api.call(AdminUniversitiesApi.endpoints.update, { params: { id }, body });
  }

  deleteUniversity(id: number) {
    return this.api.call(AdminUniversitiesApi.endpoints.remove, { params: { id } });
  }
}
