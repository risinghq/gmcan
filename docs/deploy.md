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
   first news item and member when they exist. It tries a failed page again for
   30 seconds and prints each retry, because the previous version of a Worker
   can still answer just after a deploy.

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
                └──► gmcan-api (Hono) ──► D1 database  gmcan-db
                                     └──► R2 bucket    gmcan-assets
```

| Worker       | Config                                                    | Serves                                                                         |
| ------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `gmcan-web`  | [`apps/web/wrangler.jsonc`](../apps/web/wrangler.jsonc)   | Pages, static files, and `/api` and `/admin` by proxy                          |
| `gmcan-site` | [`apps/site/wrangler.jsonc`](../apps/site/wrangler.jsonc) | Every page but sign-in, password reset and the dashboard. It has no public URL |
| `gmcan-api`  | [`apps/api/wrangler.jsonc`](../apps/api/wrangler.jsonc)   | The API. It has no public URL                                                  |

The browser talks to one origin, so the `SameSite=Strict` session cookie is sent
on every API call.

`gmcan-site`, `gmcan-api` and the D1 primary all run in Virginia. A page makes
several reads in a row, so the distance between them counts several times and
the distance to the visitor once. `placement` in each `wrangler.jsonc` sets the
region of the Workers. A database keeps the data center it was created in, so
[create it there](#create-the-database).

## First deployment

Run from `apps/api` unless noted. The Workers free plan is enough.

1. [Create the database](#create-the-database), then the bucket:

   ```sh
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

   It gives the 32 sample accounts the `SEED_PASSWORD` from `.env`. Delete or
   change those accounts from the dashboard once members have their own.

8. Add `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `SEED_PASSWORD` to
   the `production` environment of the GitHub repository.

Email stays off until you configure it ([email](email.md)).

### Create the database

```sh
bunx wrangler d1 create gmcan-db --location enam
```

Put the id it prints into `d1_databases[0].database_id` in
[`wrangler.jsonc`](../apps/api/wrangler.jsonc). The location covers all of
eastern North America, so check where the database landed:

```sh
bunx wrangler d1 execute DB --remote --json --command 'select 1' | grep served_by_colo
```

`IAD` is Virginia. While it names another data center and the database is still
empty, delete it and create it again.

## Check a deployment

```sh
bun scripts/smoke.ts https://<site>
curl -s https://<site>/config.json
curl -s 'https://<site>/api/news?pageSize=1'
curl -s -o /dev/null -w '%{http_code}\n' https://<site>/
curl -si -X POST https://<site>/admin/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@unmsm.edu.pe","password":"<SEED_PASSWORD>"}'
```

When a check fails, [Observability](observability.md) shows how to find the
cause. `bunx wrangler tail <worker>` streams the logs of `gmcan-web`,
`gmcan-site` or `gmcan-api`.

Public reads and pages are cached at the edge, so an edit shows within about a
minute ([caching](caching.md)).

## Scheduled work

`gmcan-api` runs hourly at `17 * * * *`. Each run deletes expired sessions
([`sweepExpiredSessions`](../apps/api/services/session.ts)), expired password
reset tokens
([`sweepExpiredResets`](../apps/api/services/account/password-reset.ts)) and
finished visitor call counts
([`sweepExpiredCalls`](../apps/api/services/visitor-calls.ts)), and purges the
bucket ([`purgeBucket`](../apps/api/services/assets/purge.ts),
[Bucket purge](assets.md#bucket-purge)).

## Reset the sample data

```sh
gh workflow run reset.yml
```

[`.github/workflows/reset.yml`](../.github/workflows/reset.yml) runs
`bun run reset:remote` with the `production` secrets, then fails unless
`admin@unmsm.edu.pe` signs in with `SEED_PASSWORD`. It replaces every row and
file of the deployment except the settings saved in the dashboard
([database](database.md#sample-data)). With a token in `.env`,
`bun run reset:remote` does the same from a checkout.

To change the password, put a new one in `.env`, copy it to GitHub and reset:

```sh
sed -n 's/^SEED_PASSWORD=//p' .env | tr -d '\n' | gh secret set SEED_PASSWORD --env production
gh workflow run reset.yml
```

The deploy of a push that rewrites a migration runs the same reset in place of
`migrate:remote` ([migrations](database.md#migrations)).

## Start over

Delete the database, then empty and delete the bucket. R2 refuses to delete a
bucket that still holds objects. Then repeat steps 1, 2 and 6.

```sh
bunx wrangler d1 delete gmcan-db
bunx wrangler r2 bucket delete gmcan-assets
```
