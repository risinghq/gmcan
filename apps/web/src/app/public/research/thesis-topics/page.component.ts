import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { JOIN_LINK } from "@app/public/site-map";
import { PageHeaderComponent } from "@app/shared/components/page-header.component";
import { SessionService } from "@app/shared/services/session.service";

import type { ResearchViewModel } from "../types";
import { TopicGroupComponent } from "./topic-group.component";

@Component({
  selector: "app-thesis-topics-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, RouterLink, TopicGroupComponent],
  template: `
    @let text = language().thesisText;
    <app-page-header [heading]="language().thesisTopics" [lead]="text.lead" />
    @for (line of lines(); track line.id) {
      <app-topic-group [line]="line" />
    }
    <aside>
      <p>{{ text.closing }}</p>
      <a class="button button-primary" [routerLink]="joinPath">{{ text.action }}</a>
    </aside>
  `,
  styles: `
    :host {
      display: block;
    }

    aside {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px 32px;
      margin-top: 56px;
      padding: 24px 28px;
      border-radius: var(--radius);
      background: var(--band);
    }

    p {
      max-width: 56ch;
      margin: 0;
      font-size: 16px;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
    }
  `,
})
export default class ThesisTopicsPageComponent {
  protected readonly language = inject(SessionService).language;
  protected readonly joinPath = JOIN_LINK.path;

  readonly research = input.required<ResearchViewModel>();

  protected readonly lines = computed(() => this.research().lines.filter((line) => line.thesisTopics.length > 0));
}
