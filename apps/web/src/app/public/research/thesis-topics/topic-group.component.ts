import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";

import type { ResearchLineView } from "../types";

@Component({
  selector: "app-topic-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let entry = line();
    <section [attr.aria-labelledby]="'topics-' + entry.id">
      <header>
        <h2 [id]="'topics-' + entry.id">{{ entry.name }}</h2>
        <p class="count">{{ count() }}</p>
      </header>
      <ol>
        @for (topic of entry.thesisTopics; track $index) {
          <li>{{ topic }}</li>
        }
      </ol>
    </section>
  `,
  styles: `
    :host {
      display: block;
      max-width: 72ch;
      padding-top: 40px;
    }

    header {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 4px 16px;
    }

    h2 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.3;
      color: var(--ink);
      text-wrap: balance;
    }

    .count {
      margin: 0;
      font-size: 14px;
      color: var(--text-3);
      font-variant-numeric: tabular-nums;
    }

    ol {
      margin: 16px 0 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding: 14px 0;
      border-top: 1px solid var(--rule);
      font-size: 16px;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
    }
  `,
})
export class TopicGroupComponent {
  private readonly language = inject(SessionService).language;

  readonly line = input.required<ResearchLineView>();

  protected readonly count = computed(() => {
    const total = this.line().thesisTopics.length;
    const text = this.language().thesisText;
    return `${total} ${total === 1 ? text.topic : text.topics}`;
  });
}
