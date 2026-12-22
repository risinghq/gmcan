import { AngularAppEngine, createRequestHandler } from "@angular/ssr";
import { Timing, TIMING_HEADER } from "@gmcan/contracts/timing";

import { apiArea } from "./app/api-area";
import { isSiteAsset, isSitePage } from "./app/public/site-pages";
import type { RenderContext } from "./app/render-context";
import { runtimeConfigFor } from "./app/runtime-config";
import { CONTENT_VERSION_PATH, contentVersionReader } from "./content-version";
import {
  cachedFileFetch,
  cachedPageFetch,
  type PageCache,
  type ServiceBinding,
  type WorkerContext,
} from "./edge-cache";
import { movedLocation } from "./moved-url";
import { robotsTxt, sitemapResponse } from "./seo-files";
import { withoutTracking } from "./tracking-params";

interface WebEnv {
  /** The API worker served under /api and /admin so the browser stays on one origin. */
  API?: ServiceBinding;
  ASSETS?: ServiceBinding;
  /** The worker that renders the pages moved to Astro. */
  SITE?: ServiceBinding;
  /** The site's canonical public URL, defaulting to the request origin. */
  APP_URL?: string;
  CF_VERSION_METADATA?: { id: string };
}

// Cloudflare reports the scheme after terminating TLS.
// The host always comes from the request itself.
const engine = new AngularAppEngine({ trustProxyHeaders: ["x-forwarded-proto"] });
/** One reader per isolate, so its requests share the version. */
const readContentVersion = contentVersionReader();

function timedBinding(name: string, binding: ServiceBinding, timing: Timing): ServiceBinding {
  return { fetch: (request) => timing.measureResponse(name, () => binding.fetch(request)) };
}

function timedEdgeCache(timing: Timing): PageCache {
  const cache = (caches as unknown as { default: Cache }).default;
  return {
    match: (key) => timing.measure("cache", () => cache.match(key)),
    put: (key, response) => cache.put(key, response),
    delete: (key) => cache.delete(key),
  };
}

/** Browsers revalidate pages on every visit; the colo's copy is what keeps them fast. */
async function renderPage(request: Request, env: WebEnv, context: RenderContext, timing: Timing): Promise<Response> {
  const rendered =
    env.SITE && isSitePage(new URL(request.url))
      ? await timedBinding("site", env.SITE, timing).fetch(request)
      : await timing.measure("angular", () => engine.handle(request, context));
  if (!rendered) return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not found", { status: 404 });
  if (rendered.headers.has("Cache-Control")) return rendered;
  const response = new Response(rendered.body, rendered);
  response.headers.set("Cache-Control", "no-cache");
  return response;
}

async function handle(
  request: Request,
  env: WebEnv,
  ctx: WorkerContext | undefined,
  timing: Timing,
): Promise<Response> {
  const url = new URL(request.url);
  const origin = env.APP_URL ?? url.origin;
  const api = env.API && timedBinding("api", env.API, timing);
  const context: RenderContext = { api, origin };

  if (url.pathname === "/config.json") {
    return Response.json(runtimeConfigFor(context), { headers: { "Cache-Control": "no-store" } });
  }
  if (url.pathname === "/robots.txt") return robotsTxt(origin);

  const contentVersion = async () => {
    const source = env.API;
    if (!source) return "";
    const load = () => source.fetch(new Request(`${url.origin}${CONTENT_VERSION_PATH}`));
    return timing.measure("version", () => readContentVersion(load, ctx));
  };
  if (api && url.pathname === "/sitemap.xml") {
    return sitemapResponse(origin, () => api.fetch(new Request(`${url.origin}/api/sitemap`)));
  }
  if (api && url.pathname.startsWith("/api/assets/")) {
    return cachedFileFetch(request, contentVersion, api, timedEdgeCache(timing), ctx);
  }
  if (api && apiArea(url)) return api.fetch(request);

  if (env.SITE && isSiteAsset(url)) return env.SITE.fetch(request);

  const moved = movedLocation(url);
  if (moved) return Response.redirect(new URL(moved, url.origin), 301);

  const page = withoutTracking(request);
  const render = () => renderPage(page, env, context, timing);
  if (!api) return render();
  const version = { deploy: env.CF_VERSION_METADATA?.id ?? "local", content: await contentVersion() };
  return cachedPageFetch(page, version, render, timedEdgeCache(timing), ctx);
}

/** Answers with the steps the request waited on, replacing the header of a cached or inner response. */
async function timedFetch(request: Request, env: WebEnv = {}, ctx?: WorkerContext): Promise<Response> {
  const timing = new Timing();
  const handled = await handle(request, env, ctx, timing);
  const response = new Response(handled.body, handled);
  response.headers.set(TIMING_HEADER, timing.toHeader());
  return response;
}

export const reqHandler = createRequestHandler((request) => timedFetch(request));

export default { fetch: timedFetch };
