import { NgTemplateOutlet } from "@angular/common";
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { PublicationAuthorsComponent } from "@app/public/components/publication-authors.component";
import { type PublicationDisplay, publicationLink } from "@app/public/components/publication-display";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicationAuthor, PublicPublication } from "@gmcan/contracts/public";

export type ListedPublication = PublicationDisplay<
  Omit<PublicPublication, "createdAt" | "updatedAt"> & { authors?: PublicationAuthor[] }
>;

@Component({
  selector: "app-publication-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, PublicationAuthorsComponent],
  template: `
    @let pub = publication();
    <p class="meta">
      <span class="date">{{ pub.date }}</span>
      @if (withKind()) {
        <span>{{ pub.kindLabel }}</span>
      }
      @if (pub.venue) {
        <i>{{ pub.venue }}</i>
      }
      @if (pub.place) {
        <span>{{ pub.place }}</span>
      }
    </p>

    <ng-template #title>
      @if (href(); as href) {
        <a [href]="href" target="_blank" rel="noopener">{{ pub.title }}</a>
      } @else {
        {{ pub.title }}
      }
    </ng-template>
    @if (level() === 3) {
      <h3><ng-container [ngTemplateOutlet]="title" /></h3>
    } @else {
      <h2><ng-container [ngTemplateOutlet]="title" /></h2>
    }

    @if (pub.authors?.length) {
      <app-publication-authors [authors]="pub.authors ?? []" [highlight]="highlight()" />
    }

    @if (pub.lines.length || pub.doi || pub.url || pdf()) {
      <div class="facts">
        @for (line of pub.lines; track line) {
          <span class="tag">{{ line }}</span>
        }
        @if (pub.doi) {
          <a class="doi" [href]="'https://doi.org/' + pub.doi" target="_blank" rel="noopener">doi:{{ pub.doi }}</a>
        } @else if (pub.url) {
          <a [href]="pub.url" target="_blank" rel="noopener">{{ text().record }}</a>
        }
        @if (pdf(); as pdf) {
          <a [href]="pdf" target="_blank" rel="noopener">{{ text().pdf }}</a>
        }
      </div>
    }

    @if (pub.abstract) {
      <details>
        <summary>{{ text().abstract }}</summary>
        <p>{{ pub.abstract }}</p>
      </details>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 24px 0;
      border-bottom: 1px solid var(--rule);
    }

    .meta {
      margin: 0 0 6px;
      font-size: 14px;
      line-height: 1.5;
      color: var(--text-3);

      > * + *::before {
        content: " · ";
        font-style: normal;
      }
    }

    .date {
      font-weight: 600;
      color: var(--ink);
    }

    h2,
    h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      line-height: 1.4;
      color: var(--ink);
      text-wrap: pretty;
    }

    h2 a,
    h3 a {
      color: inherit;
      text-decoration: none;

      &:hover {
        color: var(--green-dark);
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }

    app-publication-authors {
      margin-top: 8px;
    }

    .facts {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
      margin-top: 10px;
      font-size: 13px;
    }

    .tag {
      padding: 2px 8px;
      border-radius: 4px;
      background: #f1f3f1;
      line-height: 20px;
      color: var(--text-2);
    }

    .facts a {
      display: inline-flex;
      align-items: center;
      min-height: 32px;
      color: var(--green-dark);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }

    .facts .doi {
      font-family: ui-monospace, Menlo, monospace;
      color: var(--text-3);
      overflow-wrap: anywhere;
    }

    details {
      margin-top: 6px;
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
      max-width: 70ch;
      margin: 0;
      font-size: 15px;
      line-height: 1.65;
      color: var(--text-2);
      text-wrap: pretty;
    }
  `,
})
export class PublicationEntryComponent {
  private readonly language = inject(SessionService).language;
  protected readonly text = computed(() => this.language().publicationsText);

  readonly publication = input.required<ListedPublication>();
  readonly level = input<2 | 3>(2);
  readonly withKind = input(false, { transform: booleanAttribute });
  readonly highlight = input<number>();

  protected readonly pdf = computed(() => {
    const pub = this.publication();
    return pub.kindCode === "conference_paper" ? null : (pub.asset?.inline ?? null);
  });
  protected readonly href = computed(() => {
    return publicationLink(this.publication()) ?? this.pdf();
  });
}
