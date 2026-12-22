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

| Variable              | Default                 | Meaning                                                                               |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------- |
| `NODE_ENV`            | `development`           | `development`, `test` or `production`. Production requires `FRONTEND_URL`.            |
| `FRONTEND_URL`        | `http://localhost:4200` | The site's URL. The origin allowed by CORS, and the base of password reset links.     |
| `EMAIL_FROM`          | none                    | Sender address. With `RESEND_API_KEY` it turns email on ([email](email.md)).          |
| `RESEND_API_KEY`      | none                    | Resend API key. A secret.                                                             |
| `PASSWORD_RESET_FROM` | `EMAIL_FROM`            | Sender of password reset links ([email](email.md#password-resets-to-sample-members)). |

An administrator sets the address that receives membership requests in the
dashboard ([email](email.md)).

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

An administrator chooses what counts the visits in the dashboard, under "Visitas
del sitio". The database holds one identifier per service, and an empty one
turns the service off.

| Service                  | Loads                     | Gives                         |
| ------------------------ | ------------------------- | ----------------------------- |
| Cloudflare Web Analytics | With the page, no cookies | Visits and most viewed pages  |
| Google Analytics 4       | After the visitor accepts | Where visitors come from      |
| Microsoft Clarity        | After the visitor accepts | Recordings and click heatmaps |

[`analytics.ts`](../apps/site/src/scripts/analytics.ts) loads them, on the pages
`apps/site` renders only. Sign-in, password reset and the dashboard are
Angular's and load none of them. A browser that sends Global Privacy Control or
Do Not Track loads none and sees no question. The visitor changes the answer
from the footer. Turning on another service asks again.

A Cloudflare token belongs to one host. A new host, such as a custom domain,
needs its own site in the rising account:

```sh
CLOUDFLARE_ACCOUNT_ID=87dbfa4b79d775c28dda68b15f58a0cb \
  cf rum site-info create --host <host> --auto-install false
```

Its `site_token` goes in the dashboard form.

Server-side rendering accepts the hosts listed under `security.allowedHosts` in
[`angular.json`](../apps/web/angular.json): `localhost` and `*.workers.dev`. Add
the host of a custom domain there.
