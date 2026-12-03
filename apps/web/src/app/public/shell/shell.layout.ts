import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from "@angular/material/sidenav";
import { RouterOutlet } from "@angular/router";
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
  imports: [
    MatSidenavContainer,
    MatSidenav,
    MatSidenavContent,
    RouterOutlet,
    SiteHeaderComponent,
    MobileMenuComponent,
    SiteFooterComponent,
  ],
  templateUrl: "./shell.layout.html",
  styleUrl: "./shell.layout.scss",
})
export default class PublicShellLayout {
  private readonly uiState = inject(UiStateService);
  private readonly seo = inject(SeoService);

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

  constructor() {
    resetScrollOnPathChange();
  }
}
