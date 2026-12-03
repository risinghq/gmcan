import { inject } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import { AdminGroupApi } from "@gmcan/contracts/routes";
import { type Observable, of, switchMap } from "rxjs";

/** Equipment and software belong to the site's one research group; with no group there are no rows. */
export function groupRows<T>(load: (api: ApiClient, groupId: number) => Observable<T[]>): Observable<T[]> {
  const api = inject(ApiClient);
  return api.call(AdminGroupApi.endpoints.list).pipe(switchMap(([group]) => (group ? load(api, group.id) : of([]))));
}
