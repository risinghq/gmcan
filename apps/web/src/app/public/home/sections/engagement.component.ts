import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";

import { HomeSectionComponent } from "./home-section.component";

@Component({
  selector: "app-home-engagement",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSectionComponent, RouterLink],
  template: `
    @let text = labels();
    <app-home-section [heading]="text.engagement" headingId="home-engagement">
      <div class="layout">
        @if (photo(); as photo) {
          <figure>
            <img [src]="photo" alt="" loading="lazy" />
            <figcaption>{{ text.photoCaption }}</figcaption>
          </figure>
        }
        <ul>
          <li>
            <h3>{{ text.students.title }}</h3>
            <p>{{ text.students.text }}</p>
            <a class="action-link" routerLink="/about/future-work">{{ text.students.action }}</a>
          </li>
          <li>
            <h3>{{ text.researchers.title }}</h3>
            <p>{{ text.researchers.text }}</p>
            <a class="action-link" [href]="'mailto:' + email()">{{ text.researchers.action }}</a>
          </li>
          <li>
            <h3>{{ text.institutions.title }}</h3>
            <p>{{ text.institutions.text }}</p>
            <a class="action-link" routerLink="/about" fragment="servicios">{{ text.institutions.action }}</a>
          </li>
        </ul>
      </div>
    </app-home-section>
  `,
  styles: `
    .layout {
      display: grid;
      gap: 40px 56px;
      align-items: start;

      @media (min-width: 961px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    figure {
      margin: 0;
    }

    img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 19 / 10;
      object-fit: cover;
      border-radius: var(--radius);
    }

    figcaption {
      margin-top: 12px;
      font-size: 14px;
      color: var(--text-3);
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding: 28px 0;
      border-top: 1px solid var(--rule);
    }

    li:last-child {
      border-bottom: 1px solid var(--rule);
    }

    h3 {
      margin: 0 0 8px;
      font-size: 18px;
      font-weight: 600;
      color: var(--ink);
    }

    p {
      margin: 0 0 16px;
      font-size: 15px;
      line-height: 1.7;
      color: var(--text-2);
    }
  `,
})
export class HomeEngagementComponent {
  private readonly session = inject(SessionService);

  readonly photo = input.required<string | null>();
  readonly email = input.required<string>();

  protected readonly labels = computed(() => this.session.language().homePage);
}
