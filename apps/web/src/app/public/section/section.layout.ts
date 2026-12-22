import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { BreadcrumbComponent, type Crumb } from "@app/public/components/breadcrumb.component";

import { LatestNewsComponent } from "../components/latest-news.component";
import { injectCurrentUrl, pathOf } from "../shell/current-url";
import { linkMatches, sectionOf } from "../site-map";
import { SectionNavComponent } from "./section-nav.component";

@Component({
  selector: "app-section-layout",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, LatestNewsComponent, RouterOutlet, SectionNavComponent],
  template: `
    @if (section(); as section) {
      <app-breadcrumb [trail]="trail()" />
      <div class="layout">
        <app-section-nav [section]="section" [path]="path()" />
        <div class="content">
          <router-outlet />
          <app-latest-news />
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

    app-latest-news {
      margin-top: 72px;
    }
  `,
})
export default class SectionLayout {
  private readonly url = injectCurrentUrl();

  protected readonly path = computed(() => pathOf(this.url()));
  protected readonly section = computed(() => sectionOf(this.path()));

  protected readonly trail = computed<Crumb[]>(() => {
    const section = this.section();
    if (!section) return [];
    const page = section.links.find((link) => linkMatches(link, this.path()));
    return [{ label: section.label }, ...(page ? [{ label: page.label }] : [])];
  });
}
