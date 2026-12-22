# Caching

The web Worker keeps rendered pages and uploaded files in the Cache API
(`caches.default`) of the data center that served the request.
[`server.ts`](../apps/web/src/server.ts) sends every page and `/api/assets/*`
request through [`edge-cache.ts`](../apps/web/src/edge-cache.ts). Every other
`/api/*` and `/admin/*` request goes straight to the API Worker. Server renders
read the API directly, and their result is what the page cache holds.

## Files

A repeat read skips the hop to the API Worker and the read from R2.

| Aspect            | Rule                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What is cached    | `GET /api/assets/*` responses that are `200` and carry `Cache-Control: public` with a positive `max-age`.                                                                                                                       |
| Who marks them    | [`http/file-response.ts`](../apps/api/http/file-response.ts) for inline files. [`middleware/public-cache.ts`](../apps/api/middleware/public-cache.ts) adds `public, max-age=60` to downloads, which set no policy of their own. |
| Key               | The request URL, query string included, and the [content version](#content-version).                                                                                                                                            |
| Expiry            | Fresh for 60 seconds and never stale.                                                                                                                                                                                           |
| Who populates it  | The web Worker, with `cache.put` on a miss. Nothing else writes to it.                                                                                                                                                          |
| What invalidates  | A new [content version](#content-version), which moves every request to new keys.                                                                                                                                               |
| Visible to client | `X-Cache: HIT` or `MISS` on a response that was shareable or came from the cache.                                                                                                                                               |

Inline public files answer `public, max-age=31536000, immutable`
([`http/file-response.ts`](../apps/api/http/file-response.ts)). The edge still
holds their copy for 60 seconds only, but a browser that already loaded a file
keeps it for a year, so deleting a file does not remove it from that browser.

## Entry states

A page entry is absent until a request misses; it is fresh from the `put` until
60 seconds later, and `HIT`s serve it unchanged; then it is stale for an hour,
and the next request gets it as `STALE` while the web Worker renders a new copy
in the background; then the runtime treats it as absent again. A file entry is
absent again after its 60 fresh seconds. Only the web Worker moves an entry
between states, and each data center has its own copy, so two visitors in
different cities can see different versions during the same minute.

The web Worker also keeps a `refreshing` set of cache keys, in the module scope
of `edge-cache.ts`. It stops a burst of requests for one stale entry from each
starting a refresh. It lives in the memory of one isolate, so it is not shared
with other isolates or other data centers, and it holds no data a visitor sees.
A key has two states:

| State  | Entered when                                          | Left when                                                              |
| ------ | ----------------------------------------------------- | ---------------------------------------------------------------------- |
| Absent | The isolate starts, or a refresh for the key finishes | A request finds the entry stale and starts its refresh                 |
| Held   | The request that found the entry stale adds the key   | The refresh ends: the page rendered, the render threw, or `put` failed |

While a key is held, other requests for it get the stale copy and start nothing.
The refresh removes the key in a `finally`, so every way it ends releases the
key. How it ends decides the entry:

- The render is shareable: the entry is replaced and is fresh again.
- The render answers 500 or above, for example because the API failed: the old
  entry stays, and the next request finds the key absent and tries again.
  Visitors keep getting `STALE` copies until the stale hour ends.
- The render is anything else, such as a 404: the entry is deleted, so the next
  request is a `MISS`.
- The refresh throws, for example because the site Worker is unavailable: the
  error reaches `waitUntil` and the old entry stays, as with a 500.

When the runtime evicts the isolate, the set goes with it. The next request is
served by a new isolate with an empty set, finds the entry still stale in the
data center's cache, and starts one refresh. Two isolates can refresh the same
entry at once, and the second `put` overwrites the first with an equally recent
copy. A refresh that the runtime abandons without running its `finally` can
leave a key held in an isolate that stays alive. The entry then stays stale
until its retention runs out, after which the request is a `MISS`, which does
not use the set and writes a new entry.

## Content version

The API keeps one content version in the `site_state` table
([`services/content-version.ts`](../apps/api/services/content-version.ts)).
Every admin request that is not a read and answers below 400 replaces it with a
new random value
([`middleware/content-version.ts`](../apps/api/middleware/content-version.ts)).
A reset also gives it a new value, because the migration that creates the row
picks one. `GET /api/content-version` answers it with `no-store`.

The web Worker puts it in every file and page key. Each isolate keeps the last
version it read ([`content-version.ts`](../apps/web/src/content-version.ts)):

| Age of the version          | What a request does                              |
| --------------------------- | ------------------------------------------------ |
| Under 10 seconds            | Uses it                                          |
| 10 to 60 seconds            | Uses it, and the isolate asks the API afterwards |
| Over 60 seconds, or no copy | Waits for the API                                |

When the API cannot answer, the isolate keeps the last version it read.

## What a visitor sees after an edit

After an admin write, an isolate that read the content version before the write
keeps serving the old keys until it reads the version again. On a busy site that
is about 10 seconds. On a quiet one, the first request after the edit can still
get the old copy, and 60 seconds is the limit. Then its requests miss and fetch
new copies. A visitor's browser can still hold its own copy of an API response
for up to 60 seconds (`max-age=60`).

Server-side rendering reaches the API through the service binding directly, so a
new render always reads the current content.

## Pages

| Aspect         | Rule                                                                                                                                                                                                                                            |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What is cached | `GET` pages that answer `200` with `text/html` and set no cookie. For the dashboard, `/login` and `/reset-password`, which render in the browser ([`app.routes.server.ts`](../apps/web/src/app/app.routes.server.ts)), that is the empty shell. |
| Key            | The page URL without tracking parameters, the deployed version (`CF_VERSION_METADATA`) and the [content version](#content-version), so a deploy or an admin write starts an empty page cache.                                                   |
| Expiry         | Fresh for 60 seconds, then stale for an hour, answered as `HIT`, `STALE` and `MISS` in `X-Cache`.                                                                                                                                               |
| Browser        | Pages answer `Cache-Control: no-cache`, so a browser revalidates every visit and the edge copy keeps it fast.                                                                                                                                   |

Links from ads, mail and social networks carry parameters such as `utm_source`
and `fbclid`. [`tracking-params.ts`](../apps/web/src/tracking-params.ts) removes
them before the page is looked up and rendered, so those visits share the cached
copy. The browser keeps the full URL, where the analytics scripts read it.

The language of a page is part of its URL (`/en/...`), so the key needs no
`Accept-Language`.

## Build files

The Angular build names its scripts, styles and fonts by content hash
(`chunk-*`, `main-*`, `polyfills-*`, `styles-*`, `media/*`), so a changed file
always gets a new name. [`public/_headers`](../apps/web/public/_headers) serves
them, at the root and under `/en`, with `public, max-age=31536000, immutable`,
and a returning visitor loads them without a request. Other static files, such
as `img/*` and `favicon.ico`, keep the Workers default
`public, max-age=0, must-revalidate`, because their names do not change when
their content does. Pages are rendered by the Worker and `_headers` does not
apply to them.

Angular copies `public/` into each locale's folder, so the build also holds
`en/_headers`. [`public/.assetsignore`](../apps/web/public/.assetsignore) keeps
that copy out of the upload; only the root `_headers` is read.
