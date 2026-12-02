import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/shared/components/topic-glyph.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicGroupTopic } from "@gmcan/contracts/public";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-methods",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink, TopicGlyphComponent],
  template: `
    <app-home-section [heading]="heading()" headingId="home-methods">
      <ul class="card-grid">
        @for (method of methods(); track method.id) {
          <li class="surface-card">
            <div class="banner">
              @if (method.glyph) {
                <app-topic-glyph [glyph]="method.glyph" />
              } @else if (method.asset) {
                <img [src]="method.asset" alt="" loading="lazy" />
              }
            </div>
            <h3>
              <a class="stretched-link" routerLink="/about/methods">{{ method.name }}</a>
            </h3>
            <div class="description" [innerHTML]="method.description"></div>
          </li>
        }
      </ul>
    </app-home-section>
  `,
  styles: `
    .banner {
      display: grid;
      place-items: center;
      height: 104px;
      overflow: hidden;
      border-radius: var(--radius);
      background: var(--green-faint);
    }

    .banner:has(app-topic-glyph) {
      background: var(--band);
    }

    app-topic-glyph {
      width: 120px;
      height: 70px;
    }

    .banner img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    h3 {
      margin: 20px 0 12px;
      font-size: 17px;
      font-weight: 600;
      line-height: 1.35;
      color: var(--ink);
    }

    h3 a {
      color: inherit;
      text-decoration: none;
    }

    .description {
      display: -webkit-box;
      overflow: hidden;
      font-size: 15px;
      line-height: 1.6;
      color: var(--text-2);
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 5;
    }

    .description ::ng-deep p {
      display: inline;
      margin: 0;
    }
  `,
})
export class HomeMethodsComponent {
  private readonly session = inject(SessionService);

  readonly methods = input.required<PublicGroupTopic[]>();

  protected readonly heading = computed(() => this.session.language().homePage.methods);
}
