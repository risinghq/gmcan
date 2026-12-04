# Configuration

```sh
cp apps/api/.dev.vars.example apps/api/.dev.vars   # bun run setup does this once
bunx wrangler secret put RESEND_API_KEY            # a secret of the deployed API, from apps/api
```

The API reads its settings from the Worker's bindings and variables.
[`config/env.ts`](../apps/api/config/env.ts) validates them when the Worker
loads and fails with the list of problems if any value is invalid.

| Where                                                    | What it holds                                        |
| -------------------------------------------------------- | ---------------------------------------------------- |
| `vars` in [`wrangler.jsonc`](../apps/api/wrangler.jsonc) | Non-secret production settings, committed            |
| `apps/api/.dev.vars`                                     | Local overrides and secrets, not committed           |
| `wrangler secret put` or `--secrets-file`                | Secrets of the deployed Worker ([deploy](deploy.md)) |

Values in `.dev.vars` override `vars` locally.
[`.dev.vars.example`](../apps/api/.dev.vars.example) sets `NODE_ENV` and
`FRONTEND_URL` to their local values.

## Variables

| Variable              | Default                 | Meaning                                                                           |
| --------------------- | ----------------------- | --------------------------------------------------------------------------------- |
| `NODE_ENV`            | `development`           | `development`, `test` or `production`. Production requires `FRONTEND_URL`.        |
| `FRONTEND_URL`        | `http://localhost:4200` | The site's URL. The origin allowed by CORS, and the base of password reset links. |
| `EMAIL_FROM`          | none                    | Sender address. With `RESEND_API_KEY` it turns email on ([email](email.md)).      |
| `RESEND_API_KEY`      | none                    | Resend API key. A secret.                                                         |
| `INSTITUTIONAL_EMAIL` | none                    | Address that receives membership requests. Must be a valid email when set.        |

File URLs in API responses take the origin of the request
([assets](assets.md#serving-files)), so the API has no setting for its own URL.

## Web app

The Angular build carries no deployment URLs. The web Worker
([`apps/web/src/server.ts`](../apps/web/src/server.ts)) sets the API and site
URL to its own origin on every request. The rendered page embeds them, and the
Worker also serves them at `/config.json` for a page it did not render. Set the
`APP_URL` variable on `gmcan-web` to use a different canonical origin.

Under `bun run dev`, `ng serve` reads
[`src/environments/environment.ts`](../apps/web/src/environments/environment.ts):
the API at `http://localhost:3000` and the site at `http://localhost:4200`.
`ng build` replaces it with
[`environment.prod.ts`](../apps/web/src/environments/environment.prod.ts).
`ApiClient`
([`api-client.ts`](../apps/web/src/app/shared/services/api-client.ts)) builds
API addresses from `SiteUrls.api` and the endpoint's path. Code builds site
addresses with `SiteUrls.page(path)`
([`site-urls.ts`](../apps/web/src/app/shared/services/site-urls.ts)), which
joins the base and the path with exactly one slash. Both read the
`RUNTIME_CONFIG` token
([`runtime-config.ts`](../apps/web/src/app/runtime-config.ts)).

## Analytics

The public site loads Google Analytics 4 and Hotjar when the `gmcan-web` Worker
has their ids. Set them in `vars` of
[`apps/web/wrangler.jsonc`](../apps/web/wrangler.jsonc); delete one to turn that
tracker off.

| Variable            | Example        | Meaning                                        |
| ------------------- | -------------- | ---------------------------------------------- |
| `GA_MEASUREMENT_ID` | `G-BN0V0ZPQPP` | GA4 measurement id. Other formats are ignored. |
| `HOTJAR_SITE_ID`    | `2162971`      | Hotjar site id, digits only.                   |

The ids reach the browser in the runtime config
([`analytics-ids.ts`](../apps/web/src/app/analytics/analytics-ids.ts)).
[`AnalyticsService`](../apps/web/src/app/analytics/analytics.service.ts) starts
the trackers when a public page opens. It skips a browser that sends Global
Privacy Control or Do Not Track. The dashboard, login and password reset pages
never run them: a page that already tracks opens those as a new page load. The
dashboard home links an `analytics.read` member to the report of each configured
tracker.

Server-side rendering accepts the hosts listed under `security.allowedHosts` in
[`angular.json`](../apps/web/angular.json): `localhost` and `*.workers.dev`. Add
the host of a custom domain there.
