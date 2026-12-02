import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicMethod } from "@gmcan/contracts/public";

@Component({
  selector: "app-method-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink, TopicGlyphComponent],
  host: { "[id]": "'method-' + method().id" },
  template: `
    @let text = language().researchText;
    @let entry = method();
    <div class="figure">
      @if (entry.glyph) {
        <app-topic-glyph [glyph]="entry.glyph" />
      } @else if (entry.asset) {
        <img [src]="entry.asset" alt="" loading="lazy" />
      }
    </div>
    <div class="body">
      <h2>{{ entry.name }}</h2>
      <p class="summary">{{ entry.summary }}</p>
      @if (lineNames() || entry.software.length > 0) {
        <dl>
          @if (lineNames()) {
            <dt>{{ text.usedIn }}</dt>
            <dd>{{ lineNames() }}</dd>
          }
          @if (entry.software.length > 0) {
            <dt>{{ text.software }}</dt>
            <dd>
              @for (program of entry.software; track program.id) {
                <a routerLink="/about/facilities" [fragment]="'program-' + program.id">{{ program.name }}</a>{{
                  $last ? "" : ","
                }}
              }
            </dd>
          }
        </dl>
      }
      <details>
        <summary>
          {{ text.basis }}
          <app-icon class="chevron" name="chevron-down" />
        </summary>
        <div class="basis" [innerHTML]="entry.description"></div>
      </details>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 24px 40px;
      align-items: start;
      padding-top: 40px;
      scroll-margin-top: 140px;
    }

    .figure {
      display: grid;
      place-items: center;
      height: 140px;
      overflow: hidden;
      border-radius: var(--radius);
      background: var(--band);
    }

    .figure img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    app-topic-glyph {
      width: 160px;
      height: 94px;
    }

    .body {
      grid-column: span 2;
      min-width: 0;
    }

    h2 {
      margin: 0;
      font-size: clamp(24px, 2.4vw, 30px);
      font-weight: 600;
      line-height: 1.25;
      color: var(--ink);
      text-wrap: balance;
    }

    .summary {
      margin: 12px 0 0;
      font-size: 16px;
      line-height: 1.65;
      color: var(--ink);
      text-wrap: pretty;
    }

    dl {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 8px 20px;
      margin: 20px 0 0;
      font-size: 15px;
      line-height: 1.5;
    }

    dt {
      font-weight: 400;
      color: var(--text-3);
    }

    dd {
      margin: 0;
      color: var(--ink);
    }

    dd a {
      color: var(--green);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    details {
      margin-top: 20px;
      border-block: 1px solid var(--rule);
    }

    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 48px;
      font-size: 15px;
      font-weight: 600;
      color: var(--green);
      cursor: pointer;
      list-style: none;

      &::-webkit-details-marker {
        display: none;
      }
    }

    .chevron {
      transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);

      @media (prefers-reduced-motion: reduce) {
        transition: none;
      }
    }

    details[open] .chevron {
      transform: rotate(180deg);
    }

    .basis {
      padding-bottom: 16px;
      font-size: 15px;
      line-height: 1.65;
      color: var(--text-2);
      text-wrap: pretty;
    }

    .basis ::ng-deep p {
      margin: 0 0 16px;
    }

    .basis ::ng-deep > :last-child {
      margin-bottom: 0;
    }
  `,
})
export class MethodEntryComponent {
  protected readonly language = inject(SessionService).language;

  readonly method = input.required<PublicMethod>();

  protected readonly lineNames = computed(() =>
    this.method()
      .lines.map((line) => line.name)
      .join(" · "),
  );
}
