import { ViewportScroller } from "@angular/common";
import { inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";
import { distinctUntilChanged, filter, map, skip } from "rxjs";

import { pathOf } from "./current-url";

/** Scrolls to the top when the path or the page of a list changes. A filter or fragment change keeps the position. */
export function resetScrollOnPageChange(): void {
  const router = inject(Router);
  const scroller = inject(ViewportScroller);

  router.events
    .pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(({ urlAfterRedirects: url }) => `${pathOf(url)} ${router.parseUrl(url).queryParams["page"] ?? 1}`),
      distinctUntilChanged(),
      skip(1),
      takeUntilDestroyed(),
    )
    .subscribe(() => scroller.scrollToPosition([0, 0]));
}
