# Contributing

## Set up

Follow [development](../docs/development.md).

## Check your change

Run this before you open a pull request:

```sh
bun run check
```

It runs these scripts and never writes tracked files:

| Script      | What it covers                                                 |
| ----------- | -------------------------------------------------------------- |
| `lint`      | oxlint (warnings fail), oxfmt `--check`, icons, gitleaks scan  |
| `typecheck` | `tsc --noEmit` for both apps, against regenerated Worker types |
| `test`      | Web tests (vitest) and API tests (`bun test`)                  |
| `build`     | The Angular build and a `wrangler deploy --dry-run` of the API |

`bun run fix` applies safe oxlint fixes and formats with oxfmt.
[oxfmt](../.oxfmtrc.json) formats TypeScript, Markdown, YAML and JSON: print
width 120 for code, 80 for the rest, imports sorted with a blank line between
groups. Lint rules are in [`.oxlintrc.json`](../.oxlintrc.json).

## Tests

API tests live in [`apps/api/test`](../apps/api/test) and run with
`bun run test:api`. [`test/setup.ts`](../apps/api/test/setup.ts), preloaded by
[`bunfig.toml`](../apps/api/bunfig.toml), binds `DB` to an in-memory SQLite
database with the migrations applied and the lookup tables seeded, and `STORAGE`
to an in-memory bucket. The script runs files with `--parallel`, which gives
each file its own database and bucket, so a test file needs no cleanup for the
next. A plain `bun test` over several files fails at the second file, because
they would share one database. A single file runs alone with
`bun test test/<name>.test.ts`. Both bindings are fakes in
[`test/platform.ts`](../apps/api/test/platform.ts) that cover only the binding
calls the code makes, so tests need no Cloudflare runtime. The D1 fake runs a
batch in one transaction and refuses more than 100 bound parameters, as D1 does.
Write new API tests the same way: call the service or the route, and assert on
the stored result.

Seed rows with the factories in
[`test/factories.ts`](../apps/api/test/factories.ts): `seedMember`, `seedNews`
and `seedAsset` fill every column a test does not name. `seedMember` stores a
given `password` with a cheap scrypt cost; a production-cost hash takes about
150ms to make and again to verify on each login. `signIn` returns the session
cookie.

Web tests are `*.spec.ts` files next to the code and run by `ng test` (vitest).
`bun run test:web` runs them once with `--watch=false`.

## Where changes go

[Architecture](../docs/architecture.md) says what each directory owns. Common
changes:

- **A new public or admin endpoint.** Add an entry, with its permission for an
  admin endpoint, to a table in
  [`packages/contracts/src/api`](../packages/contracts/src/api). Add its handler
  to the `routes(...)` call of that resource under
  [`apps/api/routes`](../apps/api/routes), and mount a new resource in
  [`app.ts`](../apps/api/app.ts). Run `bun run routes`, then call it from the
  web with `ApiClient.call`
  ([contracts](../docs/contracts.md#requests-and-responses)).
- **A new permission.** Add it to `PermissionSchema` in
  [`packages/contracts/src/admin/account.ts`](../packages/contracts/src/admin/account.ts),
  which the API and the web both read, and to the roles that hold it in
  [`authz/permissions.ts`](../apps/api/authz/permissions.ts).
- **A schema change.** See [database](../docs/database.md#migrations).
- **A write that touches several tables.** See
  [database](../docs/database.md#transactions).
- **A new owner of uploaded files.** Add a `<slot>AssetId` column to its table
  (a migration and `schema.ts`), its slots to `ASSET_SLOTS` in
  [`contracts/src/admin/assets.ts`](../packages/contracts/src/admin/assets.ts),
  and each slot's column and file kind to `SLOTS` in
  [`services/assets/policy.ts`](../apps/api/services/assets/policy.ts)
  ([assets](../docs/assets.md)).
- **A new icon.** Pick it from [Tabler Icons](https://tabler.io/icons), import
  its SVG in [`icons.ts`](../apps/web/src/app/shared/components/icon/icons.ts),
  and draw it with `<app-icon name="..." />`. Only the imported icons ship in
  the bundle.

## Documentation

Prose lives in the README and [`docs/`](../docs/README.md). Each fact belongs to
one document; link to it from the others. When you change behavior, change the
document that owns it in the same pull request.
