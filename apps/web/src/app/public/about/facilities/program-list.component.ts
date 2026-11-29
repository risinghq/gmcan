import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicSoftware } from "@gmcan/contracts/public";

@Component({
  selector: "app-program-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <h2>{{ language().facilitiesText.software }}</h2>
    <ul>
      @for (program of software(); track program.id) {
        <li [id]="'program-' + program.id">
          <h3>
            @if (program.moreInfo) {
              <a [href]="program.moreInfo" target="_blank" rel="noopener">{{ program.name }}</a>
            } @else {
              {{ program.name }}
            }
          </h3>
          @if (program.methods.length > 0) {
            <p class="methods">
              @for (method of program.methods; track method.id) {
                <a routerLink="/about/methods" [fragment]="'method-' + method.id">{{ method.name }}</a>
              }
            </p>
          }
          <p class="description">{{ program.description }}</p>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }

    h2 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.3;
      color: var(--ink);
    }

    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
      gap: 32px 40px;
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding-top: 16px;
      border-top: 1px solid var(--rule);
      scroll-margin-top: 140px;
    }

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
      line-height: 1.4;
      color: var(--ink);
    }

    h3 a {
      color: var(--green);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .methods {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
      margin: 6px 0 0;
      font-size: 13px;
      line-height: 1.5;
    }

    .methods a {
      color: var(--text-3);
      text-decoration: none;

      &:hover {
        color: var(--green);
        text-decoration: underline;
      }
    }

    .description {
      margin: 8px 0 0;
      font-size: 15px;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
    }
  `,
})
export class ProgramListComponent {
  protected readonly language = inject(SessionService).language;

  readonly software = input.required<PublicSoftware[]>();
}
