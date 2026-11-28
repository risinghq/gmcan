import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";

import type { HomeNewsItem } from "../types";
import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-news",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink],
  template: `
    @let text = labels();
    <app-home-section [heading]="text.news" headingId="home-news">
      <a sectionLinks class="action-link" routerLink="/news">{{ text.homePage.allNews }} ({{ total() }})</a>
      <ul>
        @for (item of items(); track item.slug) {
          <li>
            <p class="meta">
              <strong>{{ item.kind }}</strong> · <time [attr.datetime]="item.publishedAt">{{ item.dateLabel }}</time>
            </p>
            <h3>
              <a class="stretched-link" [routerLink]="['/news', item.slug]">{{ item.title }}</a>
            </h3>
            <p class="author">{{ text.newsText[0].by }} {{ item.author }}</p>
          </li>
        }
      </ul>
    </app-home-section>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
      gap: 32px 40px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      position: relative;
      display: flex;
      flex-direction: column;
      padding-top: 20px;
      border-top: 2px solid var(--ink);
    }

    p {
      margin: 0;
      font-size: 14px;
      color: var(--text-3);
    }

    .meta strong {
      font-weight: 600;
      color: var(--green-dark);
    }

    h3 {
      margin: 12px 0 16px;
      font-size: 18px;
      font-weight: 600;
      line-height: 1.4;
      color: var(--ink);
    }

    h3 a {
      color: inherit;
      text-decoration: none;
    }

    li:hover h3 a {
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }

    .author {
      margin-top: auto;
      color: var(--text-2);
    }
  `,
})
export class HomeNewsComponent {
  private readonly session = inject(SessionService);

  readonly items = input.required<HomeNewsItem[]>();
  readonly total = input.required<number>();

  protected readonly labels = computed(() => this.session.language());
}
