# Architecture

GMCAN is a Bun workspace of three Cloudflare Workers: the Angular web app, the
Astro public pages and the API. They talk over HTTP and share types through
`packages/contracts`.

```text
browser ──► apps/web (Angular app on a Worker)
                │  service bindings
                ├──► apps/site (Astro public pages) ──► apps/api
                └──► apps/api (Hono Worker) ──► D1 database
                                           └──► R2 bucket (uploaded files)
                                           └──► Resend (when configured)
```

## A request

A visitor opens `/en/projects`:

1. [`server.ts`](../apps/web/src/server.ts), the web Worker, answers
   `/config.json`, `/robots.txt` and `/sitemap.xml` itself, and old URLs with a
   301 ([`moved-url.ts`](../apps/web/src/moved-url.ts)).
2. It looks the page up in the edge cache
   ([`edge-cache.ts`](../apps/web/src/edge-cache.ts), [caching](caching.md)).
3. On a miss, [`apps/site`](#appssite) renders the page. It renders every page
   except sign-in, password reset, the error page and the dashboard
   ([`site-pages.ts`](../apps/web/src/app/public/site-pages.ts)). The page's
   view calls `GET /api/projects` on the API Worker through the `API` service
   binding. If that call fails, the visitor gets `500.astro`:
   [`middleware.ts`](../apps/site/src/middleware.ts) finishes the page before
   its status is sent.
4. In the API, [`app.ts`](../apps/api/app.ts) picks the locale, the route
   validates the query, and the projects service reads D1 and returns JSON with
   file URLs on the site's origin.
5. The browser receives the HTML and a few small scripts.

Sign-in and the dashboard load the Angular app instead, which reads `/api` and
`/admin` on the same origin. `server.ts` proxies those calls to the API Worker.

Under `bun run dev` the app runs under `ng serve` on `:4200` and calls the API
on `:3000` directly ([development](development.md)).

## `packages/contracts`

`packages/contracts` contains the Zod schemas and inferred types that both sides
import. Its entry points are listed in
[`package.json`](../packages/contracts/package.json):

| Import                      | Holds                                                               |
| --------------------------- | ------------------------------------------------------------------- |
| `@gmcan/contracts/public`   | Query and response shapes of the public API                         |
| `@gmcan/contracts/admin`    | Shapes of the admin API, permissions and roles                      |
| `@gmcan/contracts/error`    | The error envelope and its codes ([API errors](api.md#errors))      |
| `@gmcan/contracts/formats`  | Slug and password rules as plain values, free of zod                |
| `@gmcan/contracts/codes`    | Fixed codes as plain values, so public pages load no zod            |
| `@gmcan/contracts/endpoint` | `resource()`, the endpoint type, and the request and response types |
| `@gmcan/contracts/api`      | The endpoint tables: one entry per method and path the API serves   |
| `@gmcan/contracts/routes`   | The tables without schemas, for the web; `bun run routes` writes it |

`/error`, `/formats` and `/routes` import no zod, so the web's initial bundle
loads without it. The `initial` budget in
[`angular.json`](../apps/web/angular.json) fails the build when it grows back.

## `apps/api`

[`worker.ts`](../apps/api/worker.ts) is the Worker entry: `fetch` serves the
Hono app built in [`app.ts`](../apps/api/app.ts), and `scheduled` sweeps expired
sessions and password reset tokens. A request passes through these layers, top
to bottom:

| Layer      | Directory                               | Owns                                                             |
| ---------- | --------------------------------------- | ---------------------------------------------------------------- |
| Middleware | [`middleware/`](../apps/api/middleware) | Locale, session, actor loading, permission guards, error mapping |
| Routes     | [`routes/`](../apps/api/routes)         | One handler per endpoint of a contracts table                    |
| Services   | [`services/`](../apps/api/services)     | Reads and writes: an aggregate's `queries.ts` and `commands.ts`  |
| Database   | [`db/`](../apps/api/db)                 | Kysely client on D1, schema types, seed, shared column lists     |
| HTTP       | [`http/`](../apps/api/http)             | Binding, validation, responses through contracts, file responses |
| Storage    | [`storage/`](../apps/api/storage)       | The R2 bucket                                                    |
| Library    | [`lib/`](../apps/api/lib)               | Pure helpers: errors, slugs, HTML, passwords, content types      |

The layers are strict: a route calls services, and a service calls `db/`. A
route never imports `db/`. The `no-restricted-imports` override for
`apps/api/routes/**` in [`.oxlintrc.json`](../.oxlintrc.json) fails the lint on
such an import; a type-only import is allowed. A service returns data and
imports no `hono`; the `apps/api/services/**` override fails the lint on it.
Each service owns every query of its aggregate in its own folder, such as
[`services/news/`](../apps/api/services/news). Another service that needs one of
them calls the owning service, as search calls `newsSearchFilter` from the news
service. A file at the top of `services/` is a read that spans aggregates (the
home page, search, sitemap, dashboard counts, content version) or a helper that
several aggregates share (slugs, mail). `lib/` imports nothing outside itself,
no `hono` and no bucket; the `apps/api/lib/**` override fails the lint on it.

### Route tree

[`app.ts`](../apps/api/app.ts) applies CORS and the error handlers to every
request, then mounts three trees:

| Mount                                | Directory                                                            | Middleware                            |
| ------------------------------------ | -------------------------------------------------------------------- | ------------------------------------- |
| `/api/email`, `/api/content-version` | [`routes/public/operational`](../apps/api/routes/public/operational) | none                                  |
| `/api/*`                             | [`routes/public/content`](../apps/api/routes/public/content)         | `requireRequestLocale`, `publicCache` |
| `/admin/*`                           | [`routes/admin`](../apps/api/routes/admin)                           | locale, `requireSession`, `loadActor` |

`/admin/auth/login` and `/admin/auth/logout` skip `requireSession`
([`middleware/auth-exempt.ts`](../apps/api/middleware/auth-exempt.ts)).

A route file binds handlers to one resource of the endpoint tables with
`routes(Resource, handlers)` from [`http/bind.ts`](../apps/api/http/bind.ts).
`routes()` adds the permission guard and input validation each endpoint declares
and writes the result through its response schema. `mount()` puts each resource
at its base path. Endpoints are listed in [API](api.md).

### Authorization

Roles map to permission sets in
[`authz/permissions.ts`](../apps/api/authz/permissions.ts). `can()` in
[`authz/policy.ts`](../apps/api/authz/policy.ts) answers a check, and
[`middleware/authz.ts`](../apps/api/middleware/authz.ts) turns it into route
guards. Each admin endpoint names its permission in its table entry, and
`routes()` applies the guard. See [authorization](authorization.md).

### Database

[`db/schema.ts`](../apps/api/db/schema.ts) types every table for Kysely;
`bun run schema` writes it from the migrated database. The tables themselves are
created by the SQL files in [`migrations/`](../apps/api/migrations).
Translatable content lives in a JSON `translations` column keyed by locale. D1
has no interactive transactions, so multi-statement writes run as one `atomic()`
batch ([database](database.md#transactions)).

News search is an FTS5 table with triggers, created by the first migration and
queried from [`services/news/queries.ts`](../apps/api/services/news/queries.ts).
Migrations and seeding are in [database](database.md).

### Sessions and reset tokens

Sessions and password reset tokens are rows that concurrent requests move. Who
may move them is in [state](state.md#sessions-and-reset-tokens).

### Assets

Files are stored in an R2 bucket. The database holds one `asset` row per file,
and each record that shows a file has a `<slot>AssetId` column that points at
its current row. [`services/assets/`](../apps/api/services/assets) owns the
rules and file kinds, and [`storage/bucket.ts`](../apps/api/storage/bucket.ts)
owns the bucket. See [assets](assets.md).

### Locale

[`middleware/public-locale.ts`](../apps/api/middleware/public-locale.ts) picks a
locale from `Accept-Language` and stores it on the request context. Services
read that locale from the `translations` column. See
[localization](localization.md).

### Configuration

[`config/env.ts`](../apps/api/config/env.ts) parses the Worker's bindings and
variables with zod when the Worker loads and throws on invalid input.
[`config.ts`](../apps/api/config.ts) gives the site URL and the origin of the
current request, the base of every file URL the API returns. Variables are
listed in [configuration](configuration.md).

## `apps/site`

[`apps/site`](../apps/site) renders public pages with Astro and sends no
framework to the browser. Each page works without script: filters, tabs and
search are links and GET forms. The files in
[`scripts/`](../apps/site/src/scripts) add live filters, the campus map and the
analytics notice.

| Directory                                    | Holds                                                               |
| -------------------------------------------- | ------------------------------------------------------------------- |
| [`pages/`](../apps/site/src/pages)           | One file per route and language, which only renders a view          |
| [`views/`](../apps/site/src/views)           | The page for both languages: it reads the API and builds the markup |
| [`layouts/`](../apps/site/src/layouts)       | The document with its header and footer, and the section page       |
| [`components/`](../apps/site/src/components) | Markup more than one view can render                                |
| [`lib/`](../apps/site/src/lib)               | API reads, languages, dates and URLs                                |

[`site-pages.ts`](../apps/web/src/app/public/site-pages.ts) names the paths that
belong to Angular. The web Worker sends every other path to `apps/site`, unknown
ones included, and the Angular router leaves the app with a full page load when
a link points to one. To add a page, build its view and add its two route files.
Set a status or a redirect in the route file: Astro ignores both inside a view.

## `apps/web`

An Angular application with standalone components, zoneless change detection and
lazy-loaded routes. Source is in [`apps/web/src/app`](../apps/web/src/app), with
the `@app/*` path alias.

`shared/` imports from no area. `public/`, `auth/` and `dashboard/` import from
`shared/` and themselves.
[`scripts/area-imports.ts`](../scripts/area-imports.ts) fails `bun run lint` on
any other import.

A dashboard preview posts the unsaved draft to `/preview`, where `apps/site`
renders it with the public page's own markup. The dialog shows the answer in a
frame that runs no scripts.

A page, resolver or data loader calls `ApiClient.call` with an endpoint from
`@gmcan/contracts/routes` in its own area. A service exists only where it holds
state across calls, as `GroupService` caches the group.

| Directory                                                           | Owns                                                                      |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [`public/`](../apps/web/src/app/public)                             | What `apps/site` shares with the app: queries and groupings               |
| [`public/components/`](../apps/web/src/app/public/components)       | The motion of the topic drawings, which `apps/site` runs                  |
| [`dashboard/`](../apps/web/src/app/dashboard)                       | Dashboard pages, routed under `/dashboard`, one folder per section        |
| [`dashboard/content/`](../apps/web/src/app/dashboard/content)       | Group content: group, about, research lines, methods, equipment, software |
| [`dashboard/forms/`](../apps/web/src/app/dashboard/forms)           | The form shell, save flow, locale form and unsaved-changes guard data     |
| [`dashboard/lists/`](../apps/web/src/app/dashboard/lists)           | The list table and name list                                              |
| [`dashboard/components/`](../apps/web/src/app/dashboard/components) | Dashboard-only UI: image field, rich text editor, toolbars, chips         |
| [`dashboard/guards/`](../apps/web/src/app/dashboard/guards)         | Dashboard route guards                                                    |
| [`auth/`](../apps/web/src/app/auth)                                 | Login and password reset pages                                            |
| [`shared/services/`](../apps/web/src/app/shared/services)           | `ApiClient` and the services that hold state: group, session, auth        |
| [`shared/testing/`](../apps/web/src/app/shared/testing)             | The fake `ApiClient` specs answer endpoints with                          |
| [`shared/components/`](../apps/web/src/app/shared/components)       | UI more than one area renders: avatar, icon, logo, tab links              |
| [`shared/routing/`](../apps/web/src/app/shared/routing)             | Page title strategy and route-derived data                                |
| [`shared/utils/`](../apps/web/src/app/shared/utils)                 | Pure formatting: dates, money, person names                               |
| [`shared/models/`](../apps/web/src/app/shared/models)               | Site languages and the empty group record                                 |

### A dashboard form

An edit screen is split in four files, each with one job:

| File                                                                                     | Owns                                                                    |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [`dashboard.resolvers.ts`](../apps/web/src/app/dashboard/dashboard.resolvers.ts)         | Loading the record and the options before the page renders              |
| [`projects/project-form.ts`](../apps/web/src/app/dashboard/projects/project-form.ts)     | The `FormGroup`, the record-to-form mapper and the form-to-write mapper |
| [`projects/project.page.ts`](../apps/web/src/app/dashboard/projects/project.page.ts)     | Page state, confirm dialogs and API calls                               |
| [`projects/project.page.html`](../apps/web/src/app/dashboard/projects/project.page.html) | The template                                                            |

The members, news and publications sections follow the same shape. The mappers
are pure, so their specs build the real form and check the write it produces
([`publication-form.spec.ts`](../apps/web/src/app/dashboard/publications/publication-form.spec.ts)).
[`dashboard/forms/`](../apps/web/src/app/dashboard/forms) holds what every edit
screen shares: the form shell, the save flow, the locale form and the
unsaved-changes guard. A save goes through `ContentFormFlow.run`
([`content-form-flow.ts`](../apps/web/src/app/dashboard/forms/content-form-flow.ts)),
which raises `busy`, runs the write, shows `success` or `failure`, and returns
to the list.

A component keeps its template inline only when it is under 20 lines; a longer
one lives in `<name>.html` next to it, with its styles in `<name>.scss`. A
routed component is a page, `<name>.page.ts` with a class ending in `Page`, or a
layout that holds child routes, `<name>.layout.ts` with a class ending in
`Layout`. Every component selector is unique. `lint:names`
([`scripts/component-names.ts`](../scripts/component-names.ts)) checks both.

[`styles.scss`](../apps/web/src/styles.scss) loads the global partials in
[`styles/`](../apps/web/src/styles), one per concern: element defaults
(`_base`), design tokens, page elements with the Material theme, Material
overrides, tables, links and buttons, layout, and the form classes the
dashboard, auth and public forms share, such as `field-row` and `required`,
which draws the red star after a label. A component styles its own layout in its
stylesheet, under a class that names the element. Spacing, sizing and colour
utility classes such as `mt-24` or `red-text` fail `styles:classes`.

### Rendering without zone.js

Angular re-renders a view only when a signal it reads changes or when an event
fires inside it. A plain field assigned in a `subscribe` callback, a timer or a
`FileReader` callback updates the component without re-rendering it, so the page
shows stale values. In development, that also raises NG0100.

- Hold any state that an asynchronous callback writes in a `signal`, and hold
  state derived from it in a `computed`.
- Load the data a page needs before it renders, with a route resolver. The
  component then reads `route.snapshot.data` synchronously in `ngOnInit`.
- Resolvers on one route run concurrently and cannot read each other's results.
  Put a value that depends on resolved data, such as a page title or a toolbar
  badge, in static route `data` as a `Derive<T>` function from
  [`derived-data.ts`](../apps/web/src/app/shared/routing/derived-data.ts). The
  title strategy and the dashboard shell evaluate it after navigation ends.

To find stale bindings, add
`provideCheckNoChangesConfig({ exhaustive: true, interval: 500 })` to
`app.config.ts` while developing. Each NG0100 in the console names the stale
binding. Do not commit the setting.

[`token.interceptor.ts`](../apps/web/src/app/token.interceptor.ts) sends every
request with credentials, adds `Accept-Language` to public API calls, and clears
the session state when an admin call returns 401, redirecting to `/login` if the
user is on a dashboard page. Services call the API only through `ApiClient`,
with an entry of the endpoint tables; the lint forbids `HttpClient` elsewhere.
The API's base URL comes from `SiteUrls`
([`shared/services/site-urls.ts`](../apps/web/src/app/shared/services/site-urls.ts)),
as [configuration](configuration.md#web-app) describes.

[`server.ts`](../apps/web/src/server.ts) is the web Worker's entry point. It
serves `/config.json`, sends `/api/*` and `/admin/*` to the API Worker, keeps
uploaded files and pages in the edge cache ([caching](caching.md)), hands
Angular's own paths to its server renderer or the static assets, and every other
page to `apps/site`. Each render gets a `RenderContext`
([`render-context.ts`](../apps/web/src/app/render-context.ts)) through Angular's
`REQUEST_CONTEXT`: the `API` binding and the site's origin. The render's URLs
and its `HttpBackend` come from that context, so concurrent renders share no
state. Old URLs answer 301 with one hop
([`moved-url.ts`](../apps/web/src/moved-url.ts)): public pages that sat under
`/home`, `?lang=` links, and English URLs of the Spanish-only dashboard.
