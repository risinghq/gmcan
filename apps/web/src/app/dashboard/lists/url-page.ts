import { type Signal, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router } from "@angular/router";
import { pageNumber } from "@app/shared/utils/paginate";
import { map } from "rxjs";

/** The page a list shows, read from `?page=` so returning from a form lands on the same page. */
export interface ListPage {
  readonly current: Signal<number>;
  /** Back to the first page, for a new search or order. */
  reset(): void;
}

export function urlPage(): ListPage {
  const route = inject(ActivatedRoute);
  const router = inject(Router);
  const current = toSignal(route.queryParamMap.pipe(map((params) => pageNumber(params.get("page") ?? undefined))), {
    initialValue: 1,
  });

  return {
    current,
    reset: () => {
      if (current() === 1) return;
      router.navigate([], { relativeTo: route, queryParams: { page: null }, queryParamsHandling: "merge" });
    },
  };
}
