import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import type { PublicNewsListItem } from "@gmcan/contracts/public";

@Component({
  selector: "app-more-news",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: "./more-news.component.html",
  styleUrl: "./more-news.component.scss",
})
export class MoreNewsComponent {
  protected readonly language = inject(SessionService).language;

  readonly items = input.required<PublicNewsListItem[]>();
  readonly total = input.required<number>();

  protected date(value: string): string {
    return dateText(value, "d MMM y", this.language().locale);
  }
}
