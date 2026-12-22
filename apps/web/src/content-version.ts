export const CONTENT_VERSION_PATH = "/api/content-version";

/** How long a reader reuses the content version before asking the API again. */
export const VERSION_SECONDS = 10;

/**
 * Reads the API's content version, which changes on every admin write and reseed, at most once per
 * VERSION_SECONDS. When the API cannot answer, the last version read stands.
 */
export function contentVersionReader(): (load: () => Promise<Response>) => Promise<string> {
  let known: { value: string; checkedAt: number } | undefined;
  return async (load) => {
    if (known && Date.now() - known.checkedAt < VERSION_SECONDS * 1000) return known.value;
    let value = known?.value ?? "";
    try {
      const response = await load();
      if (!response.ok) throw new Error(`The API answered ${response.status}`);
      value = ((await response.json()) as { version: string }).version;
    } catch (error) {
      console.error("Could not read the content version", error);
    }
    known = { value, checkedAt: Date.now() };
    return value;
  };
}
