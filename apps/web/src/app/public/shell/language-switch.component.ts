import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import { LOCALES } from "@gmcan/contracts/locale";

import { injectLanguageHrefs } from "./language-hrefs";

@Component({
  selector: "app-language-switch",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="group" i18n-aria-label aria-label="Idioma">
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
      position: relative;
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
      position: absolute;
      left: 0;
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
  readonly current = inject(SessionService).siteLanguage;
  readonly hrefs = injectLanguageHrefs();
  readonly options = LOCALES;
}
