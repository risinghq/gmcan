import { AngularAppEngine, createRequestHandler } from "@angular/ssr";

import { apiArea } from "./app/api-area";
import { isSiteAsset, isSitePage } from "./app/public/site-pages";
import type { RenderContext } from "./app/render-context";
import { runtimeConfigFor } from "./app/runtime-config";
import { CONTENT_VERSION_PATH, contentVersionReader } from "./content-version";
import { cachedFileFetch, cachedPageFetch, type ServiceBinding, type WorkerContext } from "./edge-cache";
import { movedLocation } from "./moved-url";
import { robotsTxt, sitemapResponse } from "./seo-files";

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
let readContentVersion: (() => Promise<string>) | undefined;

/** One reader per isolate, so the version is asked at most once per window however many requests arrive. */
function versionReader(api: ServiceBinding, origin: string): () => Promise<string> {
  readContentVersion ??= contentVersionReader(() => api.fetch(new Request(`${origin}${CONTENT_VERSION_PATH}`)));
  return readContentVersion;
}

function edgeCache(): Cache {
  return (caches as unknown as { default: Cache }).default;
}

/** Browsers revalidate pages on every visit; the colo's copy is what keeps them fast. */
async function renderPage(request: Request, env: WebEnv, context: RenderContext): Promise<Response> {
  const rendered =
    env.SITE && isSitePage(new URL(request.url))
      ? await env.SITE.fetch(request)
      : await engine.handle(request, context);
  if (!rendered) return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not found", { status: 404 });
  if (rendered.headers.has("Cache-Control")) return rendered;
  const response = new Response(rendered.body, rendered);
  response.headers.set("Cache-Control", "no-cache");
  return response;
}

async function handle(request: Request, env: WebEnv = {}, ctx?: WorkerContext): Promise<Response> {
  const url = new URL(request.url);
  const origin = env.APP_URL ?? url.origin;
  const context: RenderContext = { api: env.API, origin };

  if (url.pathname === "/config.json") {
    return Response.json(runtimeConfigFor(context), { headers: { "Cache-Control": "no-store" } });
  }
  if (url.pathname === "/robots.txt") return robotsTxt(origin);

  const api = env.API;
  const contentVersion = api ? versionReader(api, url.origin) : async () => "";
  if (api && url.pathname === "/sitemap.xml") {
    return sitemapResponse(origin, () => api.fetch(new Request(`${url.origin}/api/sitemap`)));
  }
  if (api && url.pathname.startsWith("/api/assets/")) {
    return cachedFileFetch(request, contentVersion, api, edgeCache(), ctx);
  }
  if (api && apiArea(url)) return api.fetch(request);

  if (env.SITE && isSiteAsset(url)) return env.SITE.fetch(request);

  const moved = movedLocation(url);
  if (moved) return Response.redirect(new URL(moved, url.origin), 301);

  if (!api) return renderPage(request, env, context);
  const version = { deploy: env.CF_VERSION_METADATA?.id ?? "local", content: await contentVersion() };
  return cachedPageFetch(request, version, () => renderPage(request, env, context), edgeCache(), ctx);
}

export const reqHandler = createRequestHandler((request) => handle(request));

export default { fetch: handle };
