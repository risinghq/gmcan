import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { Injectable, PLATFORM_ID, inject } from "@angular/core";
import { RUNTIME_CONFIG } from "@app/runtime-config";

const BEACON = "https://static.cloudflareinsights.com/beacon.min.js";

/** Loads the Cloudflare Web Analytics beacon once per page. The beacon sets no cookies and counts in-app navigation itself. */
@Injectable({ providedIn: "root" })
export class AnalyticsService {
  private readonly document = inject(DOCUMENT);
  private readonly token = inject(RUNTIME_CONFIG).analyticsToken;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private tracking = false;

  /** Starts the beacon, unless the visitor's browser asks sites not to track. */
  track(): void {
    if (this.tracking || !this.token || !this.browser || this.optedOut()) return;

    const script = this.document.createElement("script");
    script.defer = true;
    script.src = BEACON;
    script.setAttribute("data-cf-beacon", JSON.stringify({ token: this.token }));
    this.document.head.appendChild(script);
    this.tracking = true;
  }

  private optedOut(): boolean {
    const navigator = this.document.defaultView?.navigator as
      | (Navigator & { globalPrivacyControl?: boolean })
      | undefined;
    return navigator?.globalPrivacyControl === true || navigator?.doNotTrack === "1";
  }
}
