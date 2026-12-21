import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  Router,
} from "@angular/router";
import { type Observable, filter, map, of, switchMap, timer } from "rxjs";

/** A page that opens sooner than this shows no progress, so quick clicks do not flicker. */
const PATIENCE_MS = 150;

const ENDINGS = [NavigationEnd, NavigationCancel, NavigationError, NavigationSkipped];

/** Shows that the next page is on its way while the current one stays on screen. */
@Component({
  selector: "app-navigation-progress",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="status" role="status">
      @if (waiting()) {
        <ng-container i18n>Cargando la página…</ng-container>
      }
    </p>
    @if (waiting()) {
      <div class="bar"></div>
    }
  `,
  styleUrl: "./navigation-progress.component.scss",
})
export class NavigationProgressComponent {
  private readonly router = inject(Router);
  protected readonly waiting = toSignal(this.slowNavigations(), { initialValue: false });

  /** The first navigation is left out: the server already sent its page. */
  private slowNavigations(): Observable<boolean> {
    return this.router.events.pipe(
      filter(
        (event) =>
          (event instanceof NavigationStart && this.router.navigated) || ENDINGS.some((end) => event instanceof end),
      ),
      switchMap((event) => (event instanceof NavigationStart ? timer(PATIENCE_MS).pipe(map(() => true)) : of(false))),
    );
  }
}
