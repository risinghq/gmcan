import { Injectable, LOCALE_ID, inject } from "@angular/core";
import { localeLanguage } from "@app/shared/site-language";

@Injectable({ providedIn: "root" })
export class SessionService {
  readonly siteLanguage = localeLanguage(inject(LOCALE_ID));
}
