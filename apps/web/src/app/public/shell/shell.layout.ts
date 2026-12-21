import { Dialog } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, Injector, inject, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterOutlet } from "@angular/router";
import { AnalyticsNoticeComponent } from "@app/analytics/analytics-notice.component";
import { AnalyticsService } from "@app/analytics/analytics.service";
import { drawerConfig } from "@app/shared/overlay/overlay-config";
import { GroupService } from "@app/shared/services/group.service";
import { SeoService } from "@app/shared/services/seo.service";
import { UiStateService } from "@app/shared/services/ui-state.service";
import { tap } from "rxjs";

import { MobileMenuComponent } from "./mobile-menu.component";
import { resetScrollOnPathChange } from "./scroll-reset";
import { SiteFooterComponent } from "./site-footer.component";
import { SiteHeaderComponent } from "./site-header.component";

@Component({
  selector: "app-public-shell",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SiteHeaderComponent, SiteFooterComponent, AnalyticsNoticeComponent],
  templateUrl: "./shell.layout.html",
  styleUrl: "./shell.layout.scss",
})
export default class PublicShellLayout {
  private readonly uiState = inject(UiStateService);
  private readonly seo = inject(SeoService);
  private readonly dialog = inject(Dialog);
  private readonly injector = inject(Injector);
  protected readonly analytics = inject(AnalyticsService);

  readonly group = toSignal(
    inject(GroupService)
      .getGroup()
      .pipe(
        tap((group) => {
          this.uiState.setGroupInfo(group);
          this.seo.setGroup(group);
        }),
      ),
    { initialValue: this.uiState.groupInfo() },
  );
  readonly menuOpen = signal(false);

  constructor() {
    resetScrollOnPathChange();
    this.analytics.start();
  }

  openMenu(): void {
    const config = drawerConfig(this.injector, "right", "min(360px, 88vw)", $localize`Menú`);
    const ref = this.dialog.open(MobileMenuComponent, config);
    this.menuOpen.set(true);
    ref.closed.subscribe(() => this.menuOpen.set(false));
  }
}
