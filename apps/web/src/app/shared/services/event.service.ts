import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { AdminEvent, Translations } from "@gmcan/contracts/admin";
import type { Created, OkStatus, PublicEvent } from "@gmcan/contracts/public";
import { Observable } from "rxjs";

import { GLOBAL } from "./global";

export interface EventTranslation {
  name: string;
  city: string | null;
  country: string | null;
}

export interface EventWrite {
  translations: Translations<EventTranslation>;
}

@Injectable({ providedIn: "root" })
export class EventService {
  private http = inject(HttpClient);

  list(): Observable<PublicEvent[]> {
    return this.http.get<PublicEvent[]>(GLOBAL.api("events"));
  }

  listAdmin(): Observable<PublicEvent[]> {
    return this.http.get<PublicEvent[]>(GLOBAL.admin("events"));
  }

  get(id: number): Observable<AdminEvent> {
    return this.http.get<AdminEvent>(GLOBAL.admin(`events/${id}`));
  }

  create(body: EventWrite): Observable<Created> {
    return this.http.post<Created>(GLOBAL.admin("events"), body);
  }

  update(id: number, body: EventWrite): Observable<OkStatus> {
    return this.http.put<OkStatus>(GLOBAL.admin(`events/${id}`), body);
  }

  delete(id: number): Observable<OkStatus> {
    return this.http.delete<OkStatus>(GLOBAL.admin(`events/${id}`));
  }
}
