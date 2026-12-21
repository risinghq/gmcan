import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { Injectable, PLATFORM_ID, computed, inject, signal } from "@angular/core";
import { ApiClient } from "@app/shared/services/api-client";
import type { AnalyticsSettings } from "@gmcan/contracts/analytics";
import { PublicAnalyticsApi } from "@gmcan/contracts/routes";
import { EMPTY, catchError } from "rxjs";

import { type Consent, dropAnalyticsCookies, readConsent, saveConsent } from "./consent";
import { CONSENT_PROVIDERS } from "./providers";

type Queue = ((...args: unknown[]) => void) & { q?: unknown[] };
type TaggedWindow = Window & { dataLayer?: unknown[]; clarity?: Queue };

/**
 * Loads the visit counters an administrator turned on. Cloudflare's sets no cookies and starts with
 * the page. Google's and Clarity's start once the visitor accepts them.
 */
@Injectable({ providedIn: "root" })
export class AnalyticsService {
  private readonly api = inject(ApiClient);
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private started = false;

  private readonly settings = signal<AnalyticsSettings | null>(null);
  private readonly consent = signal<Consent | null>(null);
  private readonly reopened = signal(false);
  private readonly recording = signal(false);

  /** The enabled providers that need the visitor's permission. */
  readonly asksFor = computed(() => CONSENT_PROVIDERS.filter((provider) => this.settings()?.[provider]));

  /** An answer covers only the providers its question named. */
  private readonly answered = computed(() => {
    const consent = this.consent();
    return consent !== null && this.asksFor().every((provider) => consent.asked.includes(provider));
  });

  readonly asking = computed(() => this.asksFor().length > 0 && (!this.answered() || this.reopened()));
  readonly canReconsider = computed(() => this.asksFor().length > 0 && this.answered());

  /** The server asks for the settings too, so the rendered page carries them to the browser. */
  start(): void {
    if (this.started || this.optedOut()) return;
    this.started = true;
    this.api
      .call(PublicAnalyticsApi.endpoints.get)
      .pipe(catchError(() => EMPTY))
      .subscribe((settings) => {
        if (this.browser) this.apply(settings);
      });
  }

  answer(granted: boolean): void {
    const consent = { granted, asked: this.asksFor() };
    saveConsent(this.window, consent);
    this.consent.set(consent);
    this.reopened.set(false);
    if (granted) this.record();
    else if (this.recording()) this.stopRecording();
  }

  reconsider(): void {
    this.reopened.set(true);
  }

  /** Opens a private page in a new document, where no recorder runs. False when none was running. */
  leaveRecording(url: string): boolean {
    if (!this.recording()) return false;
    this.window.location.assign(url);
    return true;
  }

  private apply(settings: AnalyticsSettings): void {
    this.consent.set(readConsent(this.window));
    this.settings.set(settings);
    if (settings.cloudflare) {
      this.load("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: settings.cloudflare }),
      });
    }
    if (this.answered() && this.consent()?.granted) this.record();
  }

  private record(): void {
    const settings = this.settings();
    if (this.recording() || !settings) return;
    if (settings.google) this.loadGoogle(settings.google);
    if (settings.clarity) this.loadClarity(settings.clarity);
    this.recording.set(this.asksFor().length > 0);
  }

  /** A loaded recorder cannot be unloaded, so the page starts again without it. */
  private stopRecording(): void {
    dropAnalyticsCookies(this.document, this.window.location.hostname);
    this.window.location.reload();
  }

  private loadGoogle(id: string): void {
    const layer = (this.window.dataLayer ??= []);
    // gtag.js reads only `arguments` objects from the layer and ignores plain arrays.
    const gtag: (...args: unknown[]) => void = function () {
      // eslint-disable-next-line prefer-rest-params
      layer.push(arguments);
    };
    gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "granted",
    });
    gtag("js", new Date());
    gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
    this.load(`https://www.googletagmanager.com/gtag/js?id=${id}`);
  }

  private loadClarity(id: string): void {
    const queue: Queue = (...args) => (queue.q ??= []).push(args);
    this.window.clarity ??= queue;
    this.window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    this.load(`https://www.clarity.ms/tag/${id}`);
  }

  private load(src: string, attributes: Record<string, string> = {}): void {
    const script = this.document.createElement("script");
    script.defer = true;
    script.src = src;
    for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
    this.document.head.appendChild(script);
  }

  private optedOut(): boolean {
    if (!this.browser) return false;
    const navigator = this.window.navigator as Navigator & { globalPrivacyControl?: boolean };
    return navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  }

  private get window(): TaggedWindow {
    return this.document.defaultView as TaggedWindow;
  }
}
