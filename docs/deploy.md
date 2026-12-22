# Deploy

```sh
git push origin master
```

A push to `master` deploys the site to
<https://gmcan-web.empirical.workers.dev>. After the checks pass, the `deploy`
job in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs, in order:

1. `bun run migrate:remote` in `apps/api`, which applies new migrations
   ([database](database.md#migrations)).
2. `bun run deploy` in `apps/api`.
3. `wrangler deploy` in `apps/site`, which binds the `gmcan-api` service.
4. `wrangler deploy` in `apps/web`, which binds both. It goes last because its
   deploy starts a new page cache, so no cached page names a stylesheet the site
   no longer has.
5. `bun scripts/smoke.ts <site>`, which fails the run unless every public page
   answers 200 with one `<h1>` and an unknown path answers 404. It opens the
   first news item and member when they exist.

Both frontends ship the builds that the `check` job tested.

The job reads the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets of
the `production` environment. The same steps run by hand after
`bunx wrangler login`.

## Topology

```text
browser ──► gmcan-web (pages, static files, /api and /admin proxy)
                │  service binding SITE
                ├──► gmcan-site (Astro) ──► gmcan-api
                │  service binding API
                └──► gmcan-api (Hono) ──► D1 database  gmcan
                                     └──► R2 bucket    gmcan-assets
```

| Worker       | Config                                                    | Serves                                                                                                       |
| ------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `gmcan-web`  | [`apps/web/wrangler.jsonc`](../apps/web/wrangler.jsonc)   | Pages, static files, and `/api` and `/admin` by proxy                                                        |
| `gmcan-site` | [`apps/site/wrangler.jsonc`](../apps/site/wrangler.jsonc) | The public pages listed in [`site-pages.ts`](../apps/web/src/app/public/site-pages.ts). It has no public URL |
| `gmcan-api`  | [`apps/api/wrangler.jsonc`](../apps/api/wrangler.jsonc)   | The API. It has no public URL                                                                                |

The browser talks to one origin, so the `SameSite=Strict` session cookie is sent
on every API call. `gmcan-api` runs in `aws:us-east-1` (`placement` in its
`wrangler.jsonc`), beside the D1 primary. `bunx wrangler d1 info gmcan` names
the primary's region in `running_in_region`; move the placement with it.

## First deployment

Run from `apps/api` unless noted. The Workers free plan is enough.

1. Create the resources, then put the database id wrangler prints into
   `d1_databases[0].database_id` in
   [`wrangler.jsonc`](../apps/api/wrangler.jsonc):

   ```sh
   bunx wrangler d1 create gmcan
   bunx wrangler r2 bucket create gmcan-assets
   ```

2. Apply the schema:

   ```sh
   bun run migrate:remote
   ```

3. Set `FRONTEND_URL` in `wrangler.jsonc` to the site's URL, for example
   `https://gmcan-web.<subdomain>.workers.dev`. Add a custom domain's host to
   `security.allowedHosts` in
   [`apps/web/angular.json`](../apps/web/angular.json).

4. Deploy the API, from `apps/api`:

   ```sh
   bun run deploy
   ```

5. Deploy the public pages, from `apps/site`:

   ```sh
   bun run deploy
   ```

6. Deploy the web app, from `apps/web`:

   ```sh
   bun run deploy
   ```

7. Fill the database ([database](database.md#sample-data)). The migrations
   insert no rows; the reset creates the locales, roles, lookup values, the
   administrator and the sample content. It replaces whatever the deployed
   database and bucket hold.

   ```sh
   bun run reset:remote
   ```

   It gives the 32 sample accounts the `SEED_PASSWORD` from `.env`. Change that
   password before you run it against a site you publish, and delete or change
   the sample accounts from the dashboard.

8. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to the `production`
   environment of the GitHub repository.

Email stays off until you configure it ([email](email.md)).

## Check a deployment

```sh
bun scripts/smoke.ts https://<site>
curl -s https://<site>/config.json
curl -s 'https://<site>/api/news?pageSize=1'
curl -s -o /dev/null -w '%{http_code}\n' https://<site>/
curl -si -X POST https://<site>/admin/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@gmcan.dev","password":"<SEED_PASSWORD>"}'
```

`bunx wrangler tail gmcan-web` and `bunx wrangler tail gmcan-api` stream logs.

Public reads and pages are cached at the edge, so an edit shows within about a
minute ([caching](caching.md)).

## Scheduled work

`gmcan-api` runs hourly at `17 * * * *`. Each run deletes expired sessions
([`sweepExpiredSessions`](../apps/api/services/session.ts)) and expired password
reset tokens
([`sweepExpiredResets`](../apps/api/services/account/password-reset.ts)), and
purges the bucket ([`purgeBucket`](../apps/api/services/assets/purge.ts),
[Bucket purge](assets.md#bucket-purge)).

## Reset the sample data

```sh
gh workflow run reset.yml
```

[`.github/workflows/reset.yml`](../.github/workflows/reset.yml) runs
`bun run reset:remote` with the `production` secrets and the password in
[`.env.example`](../.env.example), then fails unless `admin@gmcan.dev` signs in.
It replaces every row and file of the deployment
([database](database.md#sample-data)). With a token in `.env`,
`bun run reset:remote` does the same from a checkout.

The deploy of a push that rewrites a migration runs the same reset in place of
`migrate:remote` ([migrations](database.md#migrations)).

## Start over

Delete the database, then empty and delete the bucket. R2 refuses to delete a
bucket that still holds objects. Then repeat steps 1, 2 and 6.

```sh
bunx wrangler d1 delete gmcan
bunx wrangler r2 bucket delete gmcan-assets
```
