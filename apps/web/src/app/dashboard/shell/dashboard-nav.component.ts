import { DialogRef } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { LogoMarkComponent } from "@app/shared/components/logo-mark.component";
import { AuthzService } from "@app/shared/services/authz.service";

import { LIST } from "../paths";
import { DASHBOARD_NAV, activeMatch, visibleNav } from "./nav";

/** The dashboard sections. Inside the drawer, following a link closes it. */
@Component({
  selector: "app-dashboard-nav",
  imports: [RouterLink, RouterLinkActive, IconComponent, LogoMarkComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./dashboard-nav.component.html",
  styleUrl: "./dashboard-nav.component.scss",
})
export class DashboardNavComponent {
  private readonly authz = inject(AuthzService);
  private readonly drawer = inject(DialogRef, { optional: true });

  readonly sections = computed(() => visibleNav(DASHBOARD_NAV, (capability) => this.authz.can(capability)));
  protected readonly activeMatch = activeMatch;
  protected readonly home = LIST.home;

  followed(): void {
    this.drawer?.close();
  }
}
