import { inject } from "@angular/core";
import type { ActivatedRouteSnapshot, ResolveFn } from "@angular/router";
import { type MemberOption, type NamedOption, toMemberOptions, toOptions } from "@app/dashboard/forms/named-option";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthzService } from "@app/shared/services/authz.service";
import type {
  AdminEvent,
  AdminFundingSource,
  AdminJournal,
  AdminNewsKind,
  AdminUniversity,
} from "@gmcan/contracts/admin";
import type { AdminMember, AdminNews, AdminProject, AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import type { PublicEvent } from "@gmcan/contracts/public";
import {
  AdminAccountApi,
  AdminEventsApi,
  AdminFundingSourcesApi,
  AdminJournalsApi,
  AdminMembersApi,
  AdminNewsApi,
  AdminNewsKindsApi,
  AdminOwnPublicationsApi,
  AdminProjectsApi,
  AdminPublicationsApi,
  AdminResearchLinesApi,
  AdminUniversitiesApi,
} from "@gmcan/contracts/routes";
import { type Observable, map, of } from "rxjs";

/** Returns null on the add route, which has no `:id`. */
export function byId<T>(route: ActivatedRouteSnapshot, load: (id: number) => Observable<T>): Observable<T | null> {
  const id = route.paramMap.get("id");
  return id === null ? of(null) : load(Number(id));
}

export const memberResolver: ResolveFn<AdminMember> = (route) =>
  inject(ApiClient).call(AdminMembersApi.endpoints.get, { params: { id: Number(route.paramMap.get("id")) } });

export const ownProfileResolver: ResolveFn<AdminMember> = () =>
  inject(ApiClient).call(AdminAccountApi.endpoints.profile);

export const memberOptionsResolver: ResolveFn<MemberOption[]> = () =>
  inject(ApiClient)
    .call(AdminMembersApi.endpoints.searchAuthors, { query: { q: "" } })
    .pipe(map(toMemberOptions));

export const authorCandidatesResolver: ResolveFn<AuthorCandidate[]> = () =>
  inject(ApiClient).call(AdminMembersApi.endpoints.searchAuthors, { query: { q: "" } });

export const adminEventsResolver: ResolveFn<PublicEvent[]> = () =>
  inject(ApiClient).call(AdminEventsApi.endpoints.list);

export const adminResearchLinesResolver: ResolveFn<NamedOption[]> = () =>
  inject(ApiClient).call(AdminResearchLinesApi.endpoints.list).pipe(map(toOptions));

export const fundingSourcesResolver: ResolveFn<NamedOption[]> = () =>
  inject(ApiClient).call(AdminFundingSourcesApi.endpoints.list);

export const fundingSourceItemResolver: ResolveFn<AdminFundingSource | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminFundingSourcesApi.endpoints.get, { params: { id } }));
};

export const newsKindItemResolver: ResolveFn<AdminNewsKind | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminNewsKindsApi.endpoints.get, { params: { id } }));
};

export const journalItemResolver: ResolveFn<AdminJournal | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminJournalsApi.endpoints.get, { params: { id } }));
};

export const universityItemResolver: ResolveFn<AdminUniversity | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminUniversitiesApi.endpoints.get, { params: { id } }));
};

export const eventItemResolver: ResolveFn<AdminEvent | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminEventsApi.endpoints.get, { params: { id } }));
};

export const projectItemResolver: ResolveFn<AdminProject | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminProjectsApi.endpoints.get, { params: { id } }));
};

export const publicationItemResolver: ResolveFn<AdminPublication | null> = (route) => {
  const api = inject(ApiClient);
  const manages = inject(AuthzService).can("publications.read");
  const { get } = (manages ? AdminPublicationsApi : AdminOwnPublicationsApi).endpoints;
  return byId(route, (id) => api.call(get, { params: { id } }));
};

export const newsItemResolver: ResolveFn<AdminNews | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminNewsApi.endpoints.get, { params: { id } }));
};
