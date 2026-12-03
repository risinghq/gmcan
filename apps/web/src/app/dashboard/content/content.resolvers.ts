import { inject } from "@angular/core";
import type { ResolveFn } from "@angular/router";
import { byId } from "@app/dashboard/dashboard.resolvers";
import { type NamedOption, toOptions } from "@app/dashboard/forms/named-option";
import { ApiClient } from "@app/shared/services/api-client";
import type {
  AdminAbout,
  AdminEquipment,
  AdminGroup,
  AdminMethod,
  AdminResearchLine,
  AdminSoftware,
} from "@gmcan/contracts/admin";
import {
  AdminEquipmentApi,
  AdminGroupApi,
  AdminMethodsApi,
  AdminResearchLinesApi,
  AdminSoftwareApi,
} from "@gmcan/contracts/routes";
import { type Observable, map, switchMap } from "rxjs";

function first<T>(rows: readonly T[], missing: string): T {
  const row = rows[0];
  if (row === undefined) throw new Error(missing);
  return row;
}

function onlyGroup(api: ApiClient): Observable<AdminGroup> {
  return api.call(AdminGroupApi.endpoints.list).pipe(map((groups) => first(groups, "No research group exists")));
}

export const contentGroupIdResolver: ResolveFn<number> = () =>
  onlyGroup(inject(ApiClient)).pipe(map((group) => group.id));

export const adminGroupResolver: ResolveFn<AdminGroup> = () => onlyGroup(inject(ApiClient));

export const adminAboutResolver: ResolveFn<AdminAbout> = () => {
  const api = inject(ApiClient);
  return onlyGroup(api).pipe(
    switchMap((group) => api.call(AdminGroupApi.endpoints.about, { params: { id: group.id } })),
    map((pages) => first(pages, "The research group has no about page")),
  );
};

export const researchLineItemResolver: ResolveFn<AdminResearchLine | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminResearchLinesApi.endpoints.get, { params: { id } }));
};

export const methodItemResolver: ResolveFn<AdminMethod | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminMethodsApi.endpoints.get, { params: { id } }));
};

export const softwareItemResolver: ResolveFn<AdminSoftware | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminSoftwareApi.endpoints.get, { params: { id } }));
};

export const equipmentItemResolver: ResolveFn<AdminEquipment | null> = (route) => {
  const api = inject(ApiClient);
  return byId(route, (id) => api.call(AdminEquipmentApi.endpoints.get, { params: { id } }));
};

export const methodOptionsResolver: ResolveFn<NamedOption[]> = () =>
  inject(ApiClient).call(AdminMethodsApi.endpoints.list).pipe(map(toOptions));

export const softwareOptionsResolver: ResolveFn<NamedOption[]> = () => {
  const api = inject(ApiClient);
  return onlyGroup(api).pipe(
    switchMap((group) => api.call(AdminGroupApi.endpoints.software, { params: { groupId: group.id } })),
    map(toOptions),
  );
};
