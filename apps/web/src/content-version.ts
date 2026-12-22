import type { WorkerContext } from "./edge-cache";

export const CONTENT_VERSION_PATH = "/api/content-version";

/** How long a reader reuses the content version before it asks the API again. */
export const VERSION_SECONDS = 10;
/** The oldest version a request may use while the reader asks again in the background. */
export const VERSION_STALE_SECONDS = 60;

/**
 * Reads the API's content version, which changes on every admin write and reseed. A request waits for
 * the API only when the last version is older than VERSION_STALE_SECONDS. When the API cannot answer,
 * the last version read stands.
 */
export function contentVersionReader(): (load: () => Promise<Response>, ctx?: WorkerContext) => Promise<string> {
  let known: { value: string; checkedAt: number } | undefined;
  let refreshing = false;

  async function ask(load: () => Promise<Response>): Promise<string> {
    let value = known?.value ?? "";
    try {
      const response = await load();
      if (!response.ok) throw new Error(`The API answered ${response.status}`);
      value = ((await response.json()) as { version: string }).version;
    } catch (error) {
      console.error("Could not read the content version", error);
    }
    known = { value, checkedAt: Date.now() };
    refreshing = false;
    return value;
  }

  return async (load, ctx) => {
    const ageSeconds = known ? (Date.now() - known.checkedAt) / 1000 : Infinity;
    if (known && ageSeconds < VERSION_SECONDS) return known.value;
    if (!known || !ctx || ageSeconds >= VERSION_STALE_SECONDS) return ask(load);
    if (!refreshing) {
      refreshing = true;
      ctx.waitUntil(ask(load));
    }
    return known.value;
  };
}
