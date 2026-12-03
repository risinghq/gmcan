import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";
import type { PublicationKindCode } from "@gmcan/contracts/public";

import { PUBLICATION_KINDS } from "./query";

const KIND_LABEL: Record<PublicationKindCode, string> = {
  journal_article: $localize`Artículos`,
  thesis: $localize`Tesis`,
  conference_paper: $localize`Ponencias en congresos`,
};

@Component({
  selector: "app-kind-tabs",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabLinksComponent],
  template: `<app-tab-links i18n-label label="Tipo de publicación" [tabs]="tabs()" />`,
})
export class KindTabsComponent {
  readonly active = input.required<PublicationKindCode>();
  readonly counts = input.required<Record<PublicationKindCode, number>>();

  protected readonly tabs = computed((): TabLink[] =>
    PUBLICATION_KINDS.map((kind) => ({
      label: `${KIND_LABEL[kind]} (${this.counts()[kind]})`,
      queryParams: { type: kind, page: null, year: null },
      current: kind === this.active(),
    })),
  );
}
