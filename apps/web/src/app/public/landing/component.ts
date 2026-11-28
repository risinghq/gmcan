import { ViewportScroller } from "@angular/common";
import { Component, computed, inject, ChangeDetectionStrategy } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { MatMenuTrigger, MatMenu, MatMenuItem } from "@angular/material/menu";
import { MatSidenavContainer, MatSidenav, MatSidenavContent } from "@angular/material/sidenav";
import { MatToolbar } from "@angular/material/toolbar";
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { GLOBAL } from "@app/shared/services/global";
import { GroupService } from "@app/shared/services/group.service";
import { SeoService } from "@app/shared/services/seo.service";
import { SessionService } from "@app/shared/services/session.service";
import { UiStateService } from "@app/shared/services/ui-state.service";
import { languagePath, type SiteLanguage } from "@app/shared/site-language";
import { distinctUntilChanged, filter, map, skip, tap } from "rxjs";

@Component({
  selector: "app-landing",
  templateUrl: "./component.html",
  styleUrl: "./component.scss",
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatSidenavContainer,
    MatSidenav,
    IconComponent,
    RouterLink,
    RouterLinkActive,
    MatSidenavContent,
    MatToolbar,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem,
    RouterOutlet,
  ],
})
export default class LandingComponent {
  private router = inject(Router);
  private groupService = inject(GroupService);
  private session = inject(SessionService);
  private uiState = inject(UiStateService);
  private seo = inject(SeoService);
  private scroller = inject(ViewportScroller);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.scroller.scrollToPosition([0, 0]));
  }

  readonly groupInfo = toSignal(
    this.groupService.getGroup().pipe(
      tap((group) => {
        this.uiState.setGroupInfo(group);
        this.seo.setGroup(group);
      }),
    ),
    { initialValue: this.uiState.groupInfo() },
  );
  readonly phoneHref = computed(() => `tel:${this.groupInfo().phone.replace(/[^\d+]/g, "")}`);
  url = GLOBAL.url;
  enteredButton = false;
  isMatMenuOpen = false;
  prevButtonTrigger = false;
  language = this.session.language();
  siteLanguage = this.session.siteLanguage;

  languageHref(language: SiteLanguage): string {
    return languagePath(this.router.url, language);
  }

  inputExpand = false;

  expandInput(): void {
    this.inputExpand = !this.inputExpand;
  }

  searchGlobal(value: string): void {
    if (value.trim()) this.router.navigate(["/search"], { queryParams: { q: value.trim() } });
  }
}
