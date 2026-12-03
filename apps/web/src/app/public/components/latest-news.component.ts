import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";

import { LATEST_NEWS, LatestNewsService } from "./latest-news.service";

@Component({
  selector: "app-latest-news",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: "./latest-news.component.html",
  styleUrl: "./latest-news.component.scss",
})
export class LatestNewsComponent {
  private readonly locale = inject(SessionService).siteLanguage;
  private readonly latest = toSignal(inject(LatestNewsService).load());

  /** The slug of the article the page already shows. */
  readonly exclude = input<string>();

  protected readonly items = computed(() =>
    (this.latest()?.items ?? []).filter((item) => item.slug !== this.exclude()).slice(0, LATEST_NEWS),
  );
  protected readonly total = computed(() => this.latest()?.total ?? 0);

  protected date(value: string): string {
    return dateText(value, "d MMM y", this.locale);
  }
}
