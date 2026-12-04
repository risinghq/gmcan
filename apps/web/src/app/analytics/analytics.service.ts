import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { Injectable, PLATFORM_ID, inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";
import { RUNTIME_CONFIG } from "@app/runtime-config";

import { loadGoogleAnalytics, loadHotjar } from "./trackers";

/** Loads the configured trackers once per page, on the public site only. */
@Injectable({ providedIn: "root" })
export class AnalyticsService {
  private readonly document = inject(DOCUMENT);
  private readonly ids = inject(RUNTIME_CONFIG).analytics;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private tracking = false;

  /** Whether trackers run in this page. They keep running until the page unloads. */
  get active(): boolean {
    return this.tracking;
  }

  /** Starts the trackers, unless the visitor's browser asks sites not to track. */
  track(): void {
    if (this.tracking || !this.browser || this.optedOut()) return;
    const { googleAnalytics, hotjar } = this.ids;
    if (googleAnalytics) loadGoogleAnalytics(this.document, googleAnalytics);
    if (hotjar) loadHotjar(this.document, hotjar);
    this.tracking = Boolean(googleAnalytics || hotjar);
  }

  private optedOut(): boolean {
    const navigator = this.document.defaultView?.navigator as
      | (Navigator & { globalPrivacyControl?: boolean })
      | undefined;
    return navigator?.globalPrivacyControl === true || navigator?.doNotTrack === "1";
  }
}

/**
 * Keeps the trackers out of the members' area. A page that runs them opens the area as a new page load instead,
 * because neither tracker can be stopped once started.
 */
export const untrackedGuard: CanActivateFn = (_route, state) => {
  if (!inject(AnalyticsService).active) return true;
  inject(DOCUMENT).defaultView?.location.assign(state.url);
  return false;
};
