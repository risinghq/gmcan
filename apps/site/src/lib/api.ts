import { type Endpoint, pathOf, type Response as Output, type Route } from "@gmcan/contracts/endpoint";
import { env } from "cloudflare:workers";

import { siteFor } from "./language";

type Query = Record<string, string | number>;

interface Page {
  url: URL;
  currentLocale: string | undefined;
}

/** Reads a public endpoint in the page's language. The API builds its image URLs on the origin it is asked from. */
export async function read<E extends Endpoint>(
  page: Page,
  route: Route<E>,
  { params, query }: { params?: Query; query?: Query } = {},
): Promise<Output<E>> {
  const url = new URL(pathOf(route, params), page.url.origin);
  for (const [name, value] of Object.entries(query ?? {})) url.searchParams.set(name, String(value));
  const { language } = siteFor(page.currentLocale);
  const response = await env.API.fetch(url, { headers: { "Accept-Language": language } });
  if (!response.ok) throw new Error(`${url.pathname} answered ${response.status}`);
  return response.json();
}
