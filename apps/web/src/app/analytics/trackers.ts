type TrackerWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  hj?: ((...args: unknown[]) => void) & { q?: unknown[] };
  _hjSettings?: { hjid: number; hjsv: number };
};

function addScript(document: Document, src: string): void {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

/** Google's gtag.js snippet. GA4 counts each in-app navigation from the browser's history events. */
export function loadGoogleAnalytics(document: Document, id: string): void {
  const window = document.defaultView as TrackerWindow;
  window.dataLayer ??= [];
  window.gtag = function gtag() {
    // gtag.js reads the arguments object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", id);
  addScript(document, `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
}

/** Hotjar's tracking snippet. It follows in-app navigation on its own. */
export function loadHotjar(document: Document, id: string): void {
  const window = document.defaultView as TrackerWindow;
  window.hj ??= function hj() {
    // eslint-disable-next-line prefer-rest-params
    (window.hj!.q ??= []).push(arguments);
  };
  // Hotjar's script reads this global by name.
  // eslint-disable-next-line no-underscore-dangle
  window._hjSettings = { hjid: Number(id), hjsv: 6 };
  addScript(document, `https://static.hotjar.com/c/hotjar-${id}.js?sv=6`);
}
