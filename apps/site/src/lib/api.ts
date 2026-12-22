import type { SiteLanguage } from "@app/shared/site-language";
import { type Endpoint, pathOf, type Response as Output, type Route } from "@gmcan/contracts/endpoint";
import { env } from "cloudflare:workers";

type Query = Record<string, string | number>;

/** Reads a public endpoint through the service binding, which ignores the host. */
export async function read<E extends Endpoint>(
  route: Route<E>,
  language: SiteLanguage,
  { params, query }: { params?: Query; query?: Query } = {},
): Promise<Output<E>> {
  const url = new URL(pathOf(route, params), "https://api");
  for (const [name, value] of Object.entries(query ?? {})) url.searchParams.set(name, String(value));
  const response = await env.API.fetch(url, { headers: { "Accept-Language": language } });
  if (!response.ok) throw new Error(`${url.pathname} answered ${response.status}`);
  return response.json();
}
