import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
import { SessionService } from "@app/shared/services/session.service";

import type { ResearchLineView } from "../types";

@Component({
  selector: "app-line-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TopicGlyphComponent],
  template: `
    @let text = language().researchText;
    @let entry = line();
    <article [attr.aria-labelledby]="'line-' + entry.id">
      <header>
        <div class="tile">
          @if (entry.glyph) {
            <app-topic-glyph [glyph]="entry.glyph" />
          } @else if (entry.asset) {
            <img [src]="entry.asset" alt="" width="56" height="56" loading="lazy" />
          }
        </div>
        <h2 [id]="'line-' + entry.id">{{ entry.name }}</h2>
      </header>
      <p class="description">{{ entry.description }}</p>

      <dl class="facts">
        @if (entry.methods.length) {
          <div>
            <dt>{{ text.methods }}</dt>
            <dd class="chips">
              @for (method of entry.methods; track method.id) {
                <a class="chip" routerLink="/about/methods" [fragment]="'method-' + method.id">{{ method.name }}</a>
              }
            </dd>
          </div>
        }
        @if (entry.systems) {
          <div>
            <dt>{{ text.systems }}</dt>
            <dd>{{ entry.systems }}</dd>
          </div>
        }
      </dl>

      @if (entry.publications.length) {
        <h3>{{ text.publications }}</h3>
        <ul class="publications">
          @for (publication of entry.publications; track publication.id) {
            <li>
              <span class="title">{{ publication.title }}</span>
              <span class="meta">{{ publication.meta }}</span>
            </li>
          }
        </ul>
      }

      @for (project of entry.ongoingProjects; track project.code) {
        <p class="project">
          {{ text.ongoingProject }}:
          <a routerLink="/projects">{{ project.title }} ({{ project.code }})</a>
        </p>
      }
    </article>
  `,
  styles: `
    :host {
      display: block;
      padding-top: 40px;
      scroll-margin-top: 140px;
    }

    header {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .tile {
      flex-shrink: 0;
      width: 56px;
      height: 56px;
      overflow: hidden;
      border-radius: var(--radius);
      background: var(--green-faint);
    }

    .tile img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    app-topic-glyph {
      width: 40px;
      height: 40px;
      margin: 8px;
    }

    h2 {
      margin: 0;
      font-size: clamp(24px, 2.4vw, 30px);
      font-weight: 600;
      line-height: 1.25;
      color: var(--ink);
      text-wrap: balance;
    }

    .description {
      max-width: 68ch;
      margin: 20px 0 0;
      font-size: 16px;
      line-height: 1.65;
      color: var(--ink);
      text-wrap: pretty;
    }

    .facts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
      gap: 16px 32px;
      margin: 24px 0 0;
      font-size: 15px;
    }

    dt {
      margin-bottom: 6px;
      font-weight: 400;
      color: var(--text-3);
    }

    dd {
      margin: 0;
      color: var(--ink);
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .chip {
      padding: 2px 8px;
      border-radius: var(--radius);
      background: var(--band);
      font-size: 13px;
      line-height: 20px;
      color: var(--text-2);
      text-decoration: none;
    }

    .chip:hover {
      color: var(--green);
    }

    h3 {
      margin: 32px 0 0;
      font-size: 17px;
      font-weight: 600;
      color: var(--ink);
    }

    .publications {
      margin: 8px 0 0;
      padding: 0;
      list-style: none;
    }

    .publications li {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 12px 0;
      border-bottom: 1px solid var(--rule);
    }

    .title {
      font-size: 16px;
      font-weight: 500;
      line-height: 1.45;
      color: var(--ink);
    }

    .meta {
      font-size: 14px;
      color: var(--text-3);
    }

    .project {
      margin: 20px 0 0;
      font-size: 15px;
      color: var(--text-2);
    }

    .project a {
      font-weight: 600;
      color: var(--green);
    }
  `,
})
export class LineEntryComponent {
  protected readonly language = inject(SessionService).language;

  readonly line = input.required<ResearchLineView>();
}
