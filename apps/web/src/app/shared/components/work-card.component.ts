import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

export type WorkLink = { kind: "route"; path: string } | { kind: "external"; url: string };

export type WorkCard = {
  key: string;
  kind: string;
  date: string;
  title: string;
  source: string | null;
  people: string;
  tag: string | null;
  reference: string | null;
  link: WorkLink;
};

/** A project or publication summary whose whole surface opens `link`. */
@Component({
  selector: "app-work-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { class: "surface-card" },
  template: `
    @let work = card();
    @let link = work.link;
    <p class="meta">
      <strong>{{ work.kind }}</strong> · <span>{{ work.date }}</span>
    </p>
    <h3>
      @if (link.kind === "route") {
        <a class="stretched-link" [routerLink]="link.path">{{ work.title }}</a>
      } @else {
        <a class="stretched-link" [href]="link.url" target="_blank" rel="noopener">{{ work.title }}</a>
      }
    </h3>
    @if (work.source) {
      <p class="source">{{ work.source }}</p>
    }
    <p class="people">{{ work.people }}</p>
    <footer>
      @if (work.tag) {
        <span class="tag">{{ work.tag }}</span>
      }
      @if (work.reference) {
        <code>{{ work.reference }}</code>
      }
    </footer>
  `,
  styles: `
    :host {
      height: 100%;
      font-size: 14px;
      line-height: 1.5;
      color: var(--text-2);
    }

    p {
      margin: 0;
    }

    .meta {
      color: var(--text-3);
    }

    .meta strong {
      font-weight: 600;
      color: var(--ink);
    }

    h3 {
      margin: 8px 0 12px;
      font-size: 17px;
      font-weight: 600;
      line-height: 1.4;
      color: var(--ink);
    }

    h3 a {
      color: inherit;
      text-decoration: none;
    }

    .source {
      margin-bottom: 12px;
      font-style: italic;
    }

    footer {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      margin-top: auto;
      padding-top: 16px;
      border-top: 1px solid var(--rule);
    }

    .people {
      margin-bottom: 16px;
    }

    .tag {
      padding: 2px 8px;
      border-radius: var(--radius);
      background: var(--green-faint);
      font-size: 13px;
      color: var(--text-2);
    }

    code {
      font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
      font-size: 13px;
      color: var(--text-3);
      overflow-wrap: anywhere;
    }
  `,
})
export class WorkCardComponent {
  readonly card = input.required<WorkCard>();
}
