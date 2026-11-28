import { ViewportScroller } from "@angular/common";
import { inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";
import { distinctUntilChanged, filter, map, skip } from "rxjs";

import { pathOf } from "./current-url";

/** Scrolls to the top when the path changes. A query or fragment change keeps the position. */
export function resetScrollOnPathChange(): void {
  const router = inject(Router);
  const scroller = inject(ViewportScroller);

  router.events
    .pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => pathOf(event.urlAfterRedirects)),
      distinctUntilChanged(),
      skip(1),
      takeUntilDestroyed(),
    )
    .subscribe(() => scroller.scrollToPosition([0, 0]));
}
