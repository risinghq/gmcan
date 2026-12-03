import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import type { AboutService } from "@gmcan/contracts/public";

@Component({
  selector: "app-service-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let text = language().aboutText;
    <h2>{{ text.services }}</h2>
    <p class="lead">{{ lead() }}</p>
    <ul>
      @for (service of services(); track $index) {
        <li>
          <h3>{{ service.title }}</h3>
          <p>{{ service.description }}</p>
        </li>
      }
    </ul>
    <a class="button button-outline" [href]="mailto()">{{ text.askService }}</a>
  `,
  styles: `
    :host {
      display: block;
      padding-top: 40px;
      border-top: 1px solid var(--rule);
      scroll-margin-top: 140px;
    }

    h2 {
      margin: 0;
      font-size: clamp(24px, 2.4vw, 30px);
      font-weight: 600;
      line-height: 1.25;
      color: var(--ink);
    }

    .lead {
      max-width: 64ch;
      margin: 12px 0 0;
      font-size: 16px;
      font-weight: 300;
      line-height: 1.6;
      color: var(--text-2);
    }

    ul {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
      gap: 16px;
      margin: 24px 0 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 20px 24px;
      border: 1px solid var(--rule);
      border-radius: var(--radius);
    }

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
      line-height: 1.35;
      color: var(--ink);
    }

    li p {
      margin: 0;
      font-size: 15px;
      line-height: 1.55;
      color: var(--text-3);
      text-wrap: pretty;
    }

    .button {
      margin-top: 24px;
    }
  `,
})
export class ServiceListComponent {
  protected readonly language = inject(SessionService).language;

  readonly lead = input.required<string>();
  readonly services = input.required<AboutService[]>();
  readonly email = input.required<string>();

  protected readonly mailto = computed(
    () => `mailto:${this.email()}?subject=${encodeURIComponent(this.language().aboutText.serviceSubject)}`,
  );
}
