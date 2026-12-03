import { DialogRef } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { SearchBoxComponent } from "@app/public/components/search-box.component";
import { IconComponent } from "@app/shared/components/icon/icon.component";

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
  private readonly ref = inject(DialogRef);

  readonly nav = MAIN_NAV;
  readonly join = JOIN_LINK;
  readonly login = LOGIN_LINK;
  readonly isSection = isSection;

  close(): void {
    this.ref.close();
  }

  search(query: string): void {
    const q = query.trim();
    if (!q) return;

    this.close();
    void this.router.navigate(["/search"], { queryParams: { q } });
  }
}
