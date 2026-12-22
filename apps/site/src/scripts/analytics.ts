import { type Consent, dropAnalyticsCookies, readConsent, saveConsent } from "@app/analytics/consent";
import type { ConsentProvider } from "@app/analytics/providers";
import type { AnalyticsSettings } from "@gmcan/contracts/analytics";

type Queue = ((...args: unknown[]) => void) & { q?: unknown[] };
type TaggedWindow = Window & { dataLayer?: unknown[]; clarity?: Queue };

const page = window as TaggedWindow;

/**
 * Loads the visit counters an administrator turned on. Cloudflare's sets no cookies and starts with
 * the page. Google's and Clarity's start once the visitor accepts them.
 */
export function startAnalytics(): void {
  const notice = part("notice");
  const reconsider = part("reconsider");
  if (!notice || !reconsider || optedOut()) return;

  const settings = JSON.parse(notice.dataset["settings"] ?? "{}") as AnalyticsSettings;
  const asksFor = (["google", "clarity"] satisfies ConsentProvider[]).filter((provider) => settings[provider]);
  if (settings.cloudflare) loadCloudflare(settings.cloudflare);
  if (asksFor.length === 0) return;

  let recording = false;
  const record = () => {
    if (recording) return;
    recording = true;
    if (settings.google) loadGoogle(settings.google);
    if (settings.clarity) loadClarity(settings.clarity);
  };
  const show = (asking: boolean) => {
    notice.hidden = !asking;
    reconsider.hidden = asking;
  };
  const answer = (granted: boolean) => {
    saveConsent(window, { granted, asked: asksFor });
    show(false);
    if (granted) record();
    else if (recording) stopRecording();
  };

  const consent = readConsent(window);
  const answered = covers(consent, asksFor);
  show(!answered);
  if (answered && consent?.granted) record();

  part("accept")?.addEventListener("click", () => answer(true));
  part("decline")?.addEventListener("click", () => answer(false));
  reconsider.addEventListener("click", () => {
    notice.hidden = false;
    notice.focus();
  });
}

function part(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-analytics="${name}"]`);
}

/** An answer covers only the providers its question named. */
function covers(consent: Consent | null, asksFor: ConsentProvider[]): boolean {
  return consent !== null && asksFor.every((provider) => consent.asked.includes(provider));
}

/** A loaded recorder cannot be unloaded, so the page starts again without it. */
function stopRecording(): void {
  dropAnalyticsCookies(document, location.hostname);
  location.reload();
}

function loadCloudflare(token: string): void {
  load("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token }) });
}

function loadGoogle(id: string): void {
  const layer = (page.dataLayer ??= []);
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
  load(`https://www.googletagmanager.com/gtag/js?id=${id}`);
}

function loadClarity(id: string): void {
  const queue: Queue = (...args) => (queue.q ??= []).push(args);
  page.clarity ??= queue;
  page.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
  load(`https://www.clarity.ms/tag/${id}`);
}

function load(src: string, attributes: Record<string, string> = {}): void {
  const script = document.createElement("script");
  script.defer = true;
  script.src = src;
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

function optedOut(): boolean {
  const { doNotTrack, globalPrivacyControl } = navigator as Navigator & { globalPrivacyControl?: boolean };
  return globalPrivacyControl === true || doNotTrack === "1";
}
