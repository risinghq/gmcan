import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { type WorkCard, WorkCardComponent } from "@app/shared/components/work-card.component";
import { SessionService } from "@app/shared/services/session.service";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-recent-work",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink, WorkCardComponent],
  template: `
    @let text = labels();
    <app-home-section [heading]="text.recentWork" headingId="home-recent-work">
      <nav sectionLinks class="links" [attr.aria-label]="text.recentWork">
        <a class="action-link" routerLink="/publications">{{ text.allPublications }} ({{ publicationTotal() }})</a>
        <a class="action-link" routerLink="/projects">{{ text.allProjects }}</a>
      </nav>
      <ul class="card-grid">
        @for (card of cards(); track card.key) {
          <li><app-work-card [card]="card" /></li>
        }
      </ul>
    </app-home-section>
  `,
  styles: `
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 24px;
      font-size: 15px;
    }
  `,
})
export class HomeRecentWorkComponent {
  private readonly session = inject(SessionService);

  readonly cards = input.required<WorkCard[]>();
  readonly publicationTotal = input.required<number>();

  protected readonly labels = computed(() => this.session.language().homePage);
}
