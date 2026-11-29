import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";

@Component({
  selector: "app-objective-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ language().aboutText.objectives }}</h2>
    <ol>
      @for (objective of objectives(); track $index) {
        <li>
          <span class="number">{{ $index + 1 }}</span>
          <span>{{ objective }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    :host {
      display: block;
      padding-top: 40px;
      border-top: 1px solid var(--rule);
    }

    h2 {
      margin: 0;
      font-size: clamp(24px, 2.4vw, 30px);
      font-weight: 600;
      line-height: 1.25;
      color: var(--ink);
    }

    ol {
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: 32px 1fr;
      gap: 12px;
      padding: 14px 0;
      border-bottom: 1px solid var(--rule);
      font-size: 16px;
      line-height: 1.55;
      color: var(--ink);
      text-wrap: pretty;
    }

    li:last-child {
      border-bottom: 0;
    }

    .number {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--green);
    }
  `,
})
export class ObjectiveListComponent {
  protected readonly language = inject(SessionService).language;

  readonly objectives = input.required<string[]>();
}
