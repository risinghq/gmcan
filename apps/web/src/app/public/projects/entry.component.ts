import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import { moneyLabel } from "@app/shared/utils/money";
import type { PublicProject } from "@gmcan/contracts/public";

@Component({
  selector: "app-project-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @let item = project();
    @let text = language().projectText;
    <p class="meta">
      <span class="code">{{ item.code }}</span> · {{ period() }}
    </p>
    <h2>{{ item.title }}</h2>
    <dl>
      @if (item.researchLine) {
        <dt>{{ text.line }}</dt>
        <dd>
          <a routerLink="/about/research-lines" [fragment]="'line-' + item.researchLineId">{{ item.researchLine }}</a>
        </dd>
      }
      <dt>{{ text.funding }}</dt>
      <dd>{{ funding() }}</dd>
      @if (item.members.length) {
        <dt>{{ text.team }}</dt>
        <dd>
          @for (member of item.members; track member.memberId; let last = $last) {
            <a [routerLink]="['/members', member.memberSlug]">{{ member.name }}</a>{{ last ? "" : "," }}
          }
        </dd>
      }
    </dl>
    @if (item.description) {
      <details>
        <summary>{{ text.summary }}</summary>
        <p>{{ item.description }}</p>
      </details>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 28px 0;
      border-bottom: 1px solid var(--rule);
    }

    .meta {
      margin: 0;
      font-size: 14px;
      color: var(--text-3);
    }

    .code {
      font-family: ui-monospace, Menlo, monospace;
      color: var(--ink);
    }

    h2 {
      margin: 8px 0 0;
      font-size: 22px;
      font-weight: 600;
      line-height: 1.35;
      color: var(--ink);
      text-wrap: pretty;
    }

    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 8px 20px;
      margin: 16px 0 0;
      font-size: 15px;
      line-height: 1.5;
      color: var(--ink);
    }

    dt {
      font-weight: 400;
      color: var(--text-3);
    }

    dd {
      margin: 0;
    }

    a {
      color: var(--green-dark);
      text-underline-offset: 3px;
    }

    details {
      margin-top: 16px;
    }

    summary {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      font-size: 15px;
      font-weight: 600;
      color: var(--green);
      cursor: pointer;
    }

    details p {
      max-width: 68ch;
      margin: 4px 0 0;
      font-size: 15px;
      line-height: 1.65;
      color: var(--text-2);
      white-space: pre-line;
      text-wrap: pretty;
    }
  `,
})
export class ProjectEntryComponent {
  protected readonly language = inject(SessionService).language;

  readonly project = input.required<PublicProject>();

  protected readonly period = computed(() => {
    const { startDate, endDate } = this.project();
    const { locale, projectText } = this.language();
    const start = dateText(startDate, "MMMM y", locale);
    return endDate ? `${start} – ${dateText(endDate, "MMMM y", locale)}` : `${projectText.since} ${start}`;
  });

  protected readonly funding = computed(() => {
    const { fundingSource, fundingSourceCode, fundedAmountMinor, currencyCode } = this.project();
    const amount = moneyLabel(fundedAmountMinor, currencyCode, this.language().locale);
    return fundingSourceCode === "none" ? amount : `${fundingSource} · ${amount}`;
  });
}
