import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/shared/components/topic-glyph.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicGroupTopic } from "@gmcan/contracts/public";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-research-lines",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink, TopicGlyphComponent],
  template: `
    <app-home-section [heading]="heading()" headingId="home-lines">
      <ul class="card-grid">
        @for (line of lines(); track line.id) {
          <li class="surface-card">
            <div class="tile">
              @if (line.glyph) {
                <app-topic-glyph [glyph]="line.glyph" />
              } @else if (line.asset) {
                <img [src]="line.asset" alt="" width="72" height="72" loading="lazy" />
              }
            </div>
            <h3>
              <a class="stretched-link" routerLink="/about/research-lines">{{ line.name }}</a>
            </h3>
            <p>{{ line.description }}</p>
          </li>
        }
      </ul>
    </app-home-section>
  `,
  styles: `
    .tile {
      width: 72px;
      height: 72px;
      overflow: hidden;
      border-radius: var(--radius);
      background: var(--green-faint);
    }

    app-topic-glyph {
      padding: 12px;
    }

    .tile img,
    app-topic-glyph {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    h3 {
      margin: 24px 0 12px;
      font-size: 19px;
      font-weight: 600;
      line-height: 1.35;
      color: var(--ink);
    }

    h3 a {
      color: inherit;
      text-decoration: none;
    }

    p {
      display: -webkit-box;
      margin: 0;
      overflow: hidden;
      font-size: 15px;
      line-height: 1.7;
      color: var(--text-2);
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 4;
    }
  `,
})
export class HomeResearchLinesComponent {
  private readonly session = inject(SessionService);

  readonly lines = input.required<PublicGroupTopic[]>();

  protected readonly heading = computed(() => this.session.language().linesInvestigation);
}
