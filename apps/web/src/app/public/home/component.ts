import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import { HomeEngagementComponent } from "./sections/engagement.component";
import { HomeHeroComponent } from "./sections/hero.component";
import { HomeMethodsComponent } from "./sections/methods.component";
import { HomeNewsComponent } from "./sections/news.component";
import { HomeRecentWorkComponent } from "./sections/recent-work.component";
import { HomeResearchLinesComponent } from "./sections/research-lines.component";
import type { HomeViewModel } from "./types";

@Component({
  selector: "app-home",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HomeEngagementComponent,
    HomeHeroComponent,
    HomeMethodsComponent,
    HomeNewsComponent,
    HomeRecentWorkComponent,
    HomeResearchLinesComponent,
  ],
  template: `
    @let page = home();
    <app-home-hero [summary]="page.summary" [counters]="page.counters" />
    <app-home-research-lines [lines]="page.researchLines" />
    <app-home-methods class="continued" [methods]="page.methods" />
    <app-home-recent-work class="band" [cards]="page.recentWork" [publicationTotal]="page.publicationTotal" />
    <app-home-engagement [photo]="page.groupPhoto" [email]="page.groupEmail" />
    @if (page.news.length) {
      <app-home-news class="ruled" [items]="page.news" [total]="page.newsTotal" />
    }
  `,
  styles: `
    :host {
      display: block;
      background: #ffffff;
    }

    .continued {
      --section-start: 8px;
    }

    .band {
      display: block;
      border-top: 1px solid var(--rule);
      background: var(--band);
    }

    .ruled {
      display: block;
      border-top: 1px solid var(--rule);
    }
  `,
})
export default class HomeComponent {
  readonly home = input.required<HomeViewModel>();
}
