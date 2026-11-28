import { ChangeDetectionStrategy, Component, computed, inject, input, output } from "@angular/core";
import { MatMenu, MatMenuItem, MatMenuTrigger } from "@angular/material/menu";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { LogoMarkComponent } from "@app/shared/components/logo-mark.component";
import { SessionService } from "@app/shared/services/session.service";

import {
  isSection,
  JOIN_LINK,
  LOGIN_LINK,
  linkMatches,
  MAIN_NAV,
  sectionMatches,
  type SiteLink,
  type SiteSection,
} from "../site-map";
import { injectCurrentUrl, pathOf } from "./current-url";
import { injectLanguageHrefs } from "./language-hrefs";
import { LanguageSwitchComponent } from "./language-switch.component";

@Component({
  selector: "app-site-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    IconComponent,
    LogoMarkComponent,
    LanguageSwitchComponent,
  ],
  templateUrl: "./site-header.component.html",
  styleUrl: "./site-header.component.scss",
})
export class SiteHeaderComponent {
  private readonly session = inject(SessionService);
  private readonly url = injectCurrentUrl();
  private readonly path = computed(() => pathOf(this.url()));

  readonly groupName = input("");
  readonly menuExpanded = input(false);
  readonly menuRequested = output<void>();

  readonly text = this.session.language;
  readonly otherLanguage = this.session.siteLanguage === "es" ? "en" : "es";
  readonly languageHrefs = injectLanguageHrefs();
  readonly nav = MAIN_NAV;
  readonly join = JOIN_LINK;
  readonly login = LOGIN_LINK;
  readonly isSection = isSection;

  readonly affiliation = computed(() => [this.groupName(), this.text().faculty].filter(Boolean).join(" · "));

  sectionActive(section: SiteSection): boolean {
    return sectionMatches(section, this.path());
  }

  linkActive(link: SiteLink): boolean {
    return linkMatches(link, this.path());
  }
}
