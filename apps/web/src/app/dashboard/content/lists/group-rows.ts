import { inject } from "@angular/core";
import { GroupService } from "@app/shared/services/group.service";
import { type Observable, of, switchMap } from "rxjs";

/** Equipment and software belong to the site's one research group; with no group there are no rows. */
export function groupRows<T>(load: (groups: GroupService, groupId: number) => Observable<T[]>): Observable<T[]> {
  const groups = inject(GroupService);
  return groups.listGroups().pipe(switchMap(([group]) => (group ? load(groups, group.id) : of([]))));
}
