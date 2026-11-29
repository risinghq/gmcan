import { Injectable, inject, signal } from "@angular/core";
import type { LookupData, PublicMember } from "@gmcan/contracts/public";
import { PublicLookupApi } from "@gmcan/contracts/routes";
import { catchError, firstValueFrom, of } from "rxjs";

import { personName } from "../utils/person-name";
import { ApiClient } from "./api-client";

// Pages and resolvers read lookups synchronously, so the app initializer awaits load() before the first route renders.
@Injectable({ providedIn: "root" })
export class LookupService {
  private api = inject(ApiClient);

  private readonly data = signal<LookupData>(this.getEmptyLookup());

  /** The build extracts routes with no API URL, so the call fails and the lookup stays empty. */
  async load(): Promise<void> {
    const data = await firstValueFrom(
      this.api.call(PublicLookupApi.endpoints.get).pipe(catchError(() => of(this.getEmptyLookup()))),
    );
    this.data.set(data);
  }

  private getEmptyLookup(): LookupData {
    return {
      memberTypes: [],
      publicationKinds: [],
      thesisKinds: [],
      newsKinds: [],
      fundingSources: [],
      currencies: [],
      roles: [],
      genders: [],
      prefixes: [],
      universities: [],
      journals: [],
      events: [],
      researchLines: [],
      locales: { supported: ["es", "en"], default: "es" },
    };
  }

  memberTypes() {
    return this.data().memberTypes;
  }

  publicationKinds() {
    return this.data().publicationKinds;
  }

  thesisKinds() {
    return this.data().thesisKinds;
  }

  newsKinds() {
    return this.data().newsKinds;
  }

  fundingSources() {
    return this.data().fundingSources;
  }

  currencies() {
    return this.data().currencies;
  }

  roles() {
    return this.data().roles;
  }

  genders() {
    return this.data().genders;
  }

  prefixes() {
    return this.data().prefixes;
  }

  researchLines() {
    return this.data().researchLines;
  }

  /** A member's public name. The "bach" prefix prints nothing. */
  memberName(member: Pick<PublicMember, "prefixCode" | "firstName" | "lastName" | "maternalName">): string {
    const shown = member.prefixCode !== "bach";
    const title = shown ? this.data().prefixes.find((item) => item.code === member.prefixCode)?.label : undefined;
    return title ? `${title} ${personName(member)}` : personName(member);
  }

  universities() {
    return this.data().universities;
  }

  journals() {
    return this.data().journals;
  }

  events() {
    return this.data().events;
  }

  locales() {
    return this.data().locales;
  }
}
