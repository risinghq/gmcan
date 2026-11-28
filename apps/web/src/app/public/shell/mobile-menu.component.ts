import { ChangeDetectionStrategy, Component, inject, output } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { SearchBoxComponent } from "@app/shared/components/search-box.component";
import { SessionService } from "@app/shared/services/session.service";

import { isSection, JOIN_LINK, LOGIN_LINK, MAIN_NAV } from "../site-map";
import { LanguageSwitchComponent } from "./language-switch.component";

@Component({
  selector: "app-mobile-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, IconComponent, SearchBoxComponent, LanguageSwitchComponent],
  templateUrl: "./mobile-menu.component.html",
  styleUrl: "./mobile-menu.component.scss",
})
export class MobileMenuComponent {
  private readonly router = inject(Router);

  readonly closed = output<void>();

  readonly text = inject(SessionService).language;
  readonly nav = MAIN_NAV;
  readonly join = JOIN_LINK;
  readonly login = LOGIN_LINK;
  readonly isSection = isSection;

  search(query: string): void {
    const q = query.trim();
    if (!q) return;

    this.closed.emit();
    void this.router.navigate(["/search"], { queryParams: { q } });
  }
}
