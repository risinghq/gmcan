import {
  type Endpoint,
  pathOf,
  type Request as Sent,
  type Response as Output,
  type Route,
} from "@gmcan/contracts/endpoint";
import { errorOf } from "@gmcan/contracts/error";
import { env } from "cloudflare:workers";

import { siteFor } from "./language";

type Query = Record<string, string | number>;

interface Page {
  url: URL;
  currentLocale: string | undefined;
  locals: App.Locals;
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
  const response = await page.locals.timing.measureResponse(stepOf(route), () =>
    env.API.fetch(url, { headers: { "Accept-Language": language } }),
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await failureOf(url, response));
  return response.json();
}

/** The route's name in the page's timing: `/api/news/:slug` is `news-slug`. */
function stepOf({ base, path }: Route): string {
  return `${base}${path}`.replace("/api/", "").match(/\w+/g)!.join("-");
}

/** Names the API's log entry for the failure, which holds its cause. */
async function failureOf(url: URL, response: Response): Promise<string> {
  const error = errorOf(await response.json().catch(() => null));
  return `${url.pathname} answered ${response.status}, traceId ${error?.traceId ?? "unknown"}`;
}

/**
 * Sends a body to a public endpoint in the page's language and says whether the API accepted it. It
 * passes on the visitor's address, which the API's rate limit counts by.
 */
export async function post<E extends Endpoint>(
  page: Page & { request: Request },
  route: Route<E>,
  { body }: Sent<E> & { body: unknown },
): Promise<boolean> {
  const { language } = siteFor(page.currentLocale);
  const response = await page.locals.timing.measureResponse(stepOf(route), () =>
    env.API.fetch(new URL(pathOf(route), page.url.origin), {
      method: "POST",
      headers: {
        "Accept-Language": language,
        "Content-Type": "application/json",
        "CF-Connecting-IP": page.request.headers.get("CF-Connecting-IP") ?? "",
      },
      body: JSON.stringify(body),
    }),
  );
  return response.ok;
}

/** Reads a public endpoint that always has an answer. */
export async function read<E extends Endpoint>(page: Page, route: Route<E>, input: Input = {}): Promise<Output<E>> {
  const found = await find(page, route, input);
  if (found === null) throw new Error(`${pathOf(route, input.params)} answered 404`);
  return found;
}
