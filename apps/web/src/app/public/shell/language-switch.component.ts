import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import type { SiteLanguage } from "@app/shared/site-language";

import { injectLanguageHrefs } from "./language-hrefs";

const OPTIONS: readonly SiteLanguage[] = ["es", "en"];

@Component({
  selector: "app-language-switch",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="group" [attr.aria-label]="text().languageNav">
      @for (option of options; track option) {
        <a
          [href]="hrefs()[option]"
          [attr.hreflang]="option"
          [attr.lang]="option"
          [attr.aria-current]="option === current ? 'true' : null"
        >
          {{ option.toUpperCase() }}
        </a>
      }
    </div>
  `,
  styles: `
    div {
      display: flex;
      align-items: center;
    }

    a {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 44px;
      min-height: 44px;
      color: inherit;
      font-size: 14px;
      text-decoration: none;
    }

    a + a::before {
      content: "|";
      margin-right: 8px;
      color: var(--field-border);
      font-weight: 400;
    }

    a:hover {
      text-decoration: underline;
    }

    a[aria-current] {
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  `,
})
export class LanguageSwitchComponent {
  private readonly session = inject(SessionService);

  readonly text = this.session.language;
  readonly current = this.session.siteLanguage;
  readonly hrefs = injectLanguageHrefs();
  readonly options = OPTIONS;
}
