import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { BreadcrumbComponent, type Crumb } from "@app/public/components/breadcrumb.component";
import { SessionService } from "@app/shared/services/session.service";

import { injectCurrentUrl, pathOf } from "../shell/current-url";
import { linkMatches, sectionOf } from "../site-map";
import { SectionNavComponent } from "./section-nav.component";

@Component({
  selector: "app-section-layout",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, RouterOutlet, SectionNavComponent],
  template: `
    @if (section(); as section) {
      <app-breadcrumb [trail]="trail()" />
      <div class="layout">
        <app-section-nav [section]="section" [path]="path()" />
        <div class="content">
          <router-outlet />
        </div>
      </div>
    } @else {
      <router-outlet />
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 24px var(--page-gutter) 64px;
      background: #ffffff;

      @media (min-width: 961px) {
        padding-bottom: 96px;
      }
    }

    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 32px;
      margin-top: 24px;

      @media (min-width: 961px) {
        grid-template-columns: 240px minmax(0, 1fr);
        gap: 64px;
        align-items: start;
        margin-top: 40px;
      }
    }

    .content {
      min-width: 0;
      max-width: 820px;
    }
  `,
})
export default class SectionLayoutComponent {
  private readonly language = inject(SessionService).language;
  private readonly url = injectCurrentUrl();

  protected readonly path = computed(() => pathOf(this.url()));
  protected readonly section = computed(() => sectionOf(this.path()));

  protected readonly trail = computed<Crumb[]>(() => {
    const section = this.section();
    if (!section) return [];
    const text = this.language();
    const page = section.links.find((link) => linkMatches(link, this.path()));
    return [{ label: text[section.label] }, ...(page ? [{ label: text[page.label] }] : [])];
  });
}
