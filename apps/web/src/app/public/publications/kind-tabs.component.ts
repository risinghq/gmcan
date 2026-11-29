import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicationKindCode } from "@gmcan/contracts/public";

import { PUBLICATION_KINDS } from "./query";

@Component({
  selector: "app-kind-tabs",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent],
  template: `<app-tab-links [label]="text().kinds" [tabs]="tabs()" />`,
})
export class KindTabsComponent {
  private readonly language = inject(SessionService).language;
  protected readonly text = computed(() => this.language().publicationsText);

  readonly active = input.required<PublicationKindCode>();
  readonly counts = input.required<Record<PublicationKindCode, number>>();

  protected readonly tabs = computed((): TabLink[] =>
    PUBLICATION_KINDS.map((kind) => ({
      label: `${this.text().tabs[kind]} (${this.counts()[kind]})`,
      queryParams: { type: kind, page: null, year: null },
      current: kind === this.active(),
    })),
  );
}
