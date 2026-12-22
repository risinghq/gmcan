import { type Endpoint, pathOf, type Response as Output, type Route } from "@gmcan/contracts/endpoint";
import { env } from "cloudflare:workers";

import { siteFor } from "./language";

type Query = Record<string, string | number>;

interface Page {
  url: URL;
  currentLocale: string | undefined;
}

interface Input {
  params?: Query;
  query?: Query;
}

/**
 * Reads a public endpoint in the page's language, or null when it answers 404.
 * The API builds its image URLs on the origin it is asked from.
 */
export async function find<E extends Endpoint>(
  page: Page,
  route: Route<E>,
  { params, query }: Input = {},
): Promise<Output<E> | null> {
  const url = new URL(pathOf(route, params), page.url.origin);
  for (const [name, value] of Object.entries(query ?? {})) url.searchParams.set(name, String(value));
  const { language } = siteFor(page.currentLocale);
  const response = await env.API.fetch(url, { headers: { "Accept-Language": language } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url.pathname} answered ${response.status}`);
  return response.json();
}

/** Reads a public endpoint that always has an answer. */
export async function read<E extends Endpoint>(page: Page, route: Route<E>, input: Input = {}): Promise<Output<E>> {
  const found = await find(page, route, input);
  if (found === null) throw new Error(`${pathOf(route, input.params)} answered 404`);
  return found;
}
