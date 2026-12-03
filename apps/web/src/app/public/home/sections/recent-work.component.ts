import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { type WorkCard, WorkCardComponent } from "@app/public/components/work-card.component";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-recent-work",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink, WorkCardComponent],
  template: `
    <app-home-section
      i18n-heading
      i18n-lead
      lead="Conoce nuestras"
      heading="publicaciones y proyectos recientes"
      headingId="home-recent-work"
    >
      <nav sectionLinks class="links" i18n-aria-label aria-label="Publicaciones y proyectos recientes">
        <a class="action-link" routerLink="/publications" i18n>Todas las publicaciones ({{ publicationTotal() }})</a>
        <a class="action-link" routerLink="/projects" i18n>Todos los proyectos</a>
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
  readonly cards = input.required<WorkCard[]>();
  readonly publicationTotal = input.required<number>();
}
