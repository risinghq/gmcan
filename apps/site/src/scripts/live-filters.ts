const TYPING_PAUSE = 200;

/**
 * Applies the filters without loading the whole page. The server renders the page for the new
 * query and this swaps in the parts marked `data-live`, so the field being typed in stays as it is.
 * Without this script the same form and links load the page.
 */
export function startLiveFilters(form: HTMLFormElement): void {
  let pending: AbortController | undefined;
  let typing: ReturnType<typeof setTimeout> | undefined;
  let shown = location.search;

  const show = async (url: string, record: "push" | "replace" | "none") => {
    clearTimeout(typing);
    pending?.abort();
    const request = (pending = new AbortController());
    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) throw new Error(`The page answered ${response.status}`);
      const next = new DOMParser().parseFromString(await response.text(), "text/html");
      if (request.signal.aborted) return;
      // The new links are relative to the new address, so it changes first.
      if (record === "push") history.pushState(null, "", url);
      if (record === "replace") history.replaceState(null, "", url);
      shown = location.search;
      swapLiveParts(next);
    } catch {
      if (!request.signal.aborted) location.assign(url);
    }
  };

  const submit = () => void show(formUrl(form), "replace");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submit();
  });
  form.addEventListener("input", (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    clearTimeout(typing);
    typing = setTimeout(submit, TYPING_PAUSE);
  });
  form.addEventListener("change", (event) => {
    if (event.target instanceof HTMLSelectElement) submit();
  });

  document.addEventListener("click", async (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("[data-live] a") : null;
    if (!link || link.target || link.origin !== location.origin || link.pathname !== location.pathname) return;
    event.preventDefault();
    const turnsPage = link.closest("[data-live='results']") !== null;
    await show(link.href, "push");
    if (turnsPage) showStart();
  });

  addEventListener("popstate", async () => {
    // Following a link to a part of the page also fires this.
    if (location.search === shown) return;
    await show(location.href, "none");
    const query = new URLSearchParams(location.search);
    for (const field of form.elements) {
      const typed = field instanceof HTMLInputElement && field.type === "search";
      if (typed || field instanceof HTMLSelectElement) field.value = query.get(field.name) ?? "";
    }
  });
}

/** Empty fields stay out of the address, and a new search starts at its first page. */
function formUrl(form: HTMLFormElement): string {
  const query = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (typeof value === "string" && value.trim()) query.append(name, value.trim());
  }
  return query.size ? `${location.pathname}?${query}` : location.pathname;
}

/** A label without its count, which changes with the search. */
const plain = (text: string | null | undefined) => text?.replace(/\(\d+\)/, "").trim();

function swapLiveParts(next: Document): void {
  const focused = document.activeElement?.closest<HTMLElement>("[data-live]");
  const focusedText = focused && document.activeElement?.textContent;
  const incoming = next.querySelectorAll("[data-live]");
  document.querySelectorAll("[data-live]").forEach((part, index) => {
    const replacement = incoming[index];
    if (replacement && part.innerHTML !== replacement.innerHTML) part.innerHTML = replacement.innerHTML;
  });
  // The link that was used has been replaced, so focus moves to the new one like it.
  if (!focused || focused.contains(document.activeElement)) return;
  const links = [...focused.querySelectorAll<HTMLElement>("a")];
  (links.find((link) => plain(link.textContent) === plain(focusedText)) ?? links[0])?.focus({ preventScroll: true });
}

/** Paging from the bottom of the list goes back to its start. */
function showStart(): void {
  const start = document.querySelector("[data-live='count'], [data-live='results']");
  if (start && start.getBoundingClientRect().top < 0) start.scrollIntoView();
}
