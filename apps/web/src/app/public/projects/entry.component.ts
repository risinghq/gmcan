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
  templateUrl: "./entry.component.html",
  styleUrl: "./entry.component.scss",
})
export class ProjectEntryComponent {
  private readonly locale = inject(SessionService).siteLanguage;

  readonly project = input.required<PublicProject>();

  protected readonly period = computed(() => {
    const { startDate, endDate } = this.project();
    const start = dateText(startDate, "MMMM y", this.locale);
    return endDate ? `${start} – ${dateText(endDate, "MMMM y", this.locale)}` : $localize`desde ${start}:start:`;
  });

  protected readonly funding = computed(() => {
    const { fundingSource, fundingSourceCode, fundedAmountMinor, currencyCode } = this.project();
    const amount = moneyLabel(fundedAmountMinor, currencyCode, this.locale);
    return fundingSourceCode === "none" ? amount : `${fundingSource} · ${amount}`;
  });
}
