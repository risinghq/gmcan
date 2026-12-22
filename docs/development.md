# Development

```sh
mise install
bun run setup
bun run dev
```

`mise install` installs the Bun, Node and gitleaks versions pinned in
[`mise.toml`](../mise.toml). `bun run setup` copies
[`.env.example`](../.env.example) to `.env` and
[`apps/api/.dev.vars.example`](../apps/api/.dev.vars.example) to
`apps/api/.dev.vars` where they are missing, with a random `SEED_PASSWORD` in
`.env`. It installs the dependencies, then runs `bun run reset`. `bun run dev`
starts the API under `wrangler dev` on <http://localhost:3000>, the web app
under `ng serve` on <http://localhost:4200> and the Astro pages under
`astro dev` on <http://localhost:4321>. A link to an Astro page moves the
browser from `:4200` to `:4321`. A link from there to an Angular page answers
404: go back to `:4200`. The dashboard's content previews come from Astro, so
they work only under `bun run preview`. The Astro pages read the API through a
service binding, so they need the API running. Both servers find each other in
the registry folder `CLOUDFLARE_DEV_REGISTRY_PATH` names in their `start`
scripts.

No Cloudflare account is needed. Wrangler emulates D1 and R2 under
`apps/api/.wrangler/state`.

## Sign in

```console
$ bun run reset
...
Sign in at http://localhost:4200/login with the SEED_PASSWORD from .env:
  administrator   admin@unmsm.edu.pe
  researcher      researcher@unmsm.edu.pe
  visitor         visitor@unmsm.edu.pe
29 more sample members share it. db/seed/data/members.json lists them.
```

`bun run reset` deletes the local database and bucket and fills them again with
the sample data ([database](database.md#sample-data)). Run it whenever local
data gets in the way.

## Preview the production build

```sh
bun run preview
```

It builds both frontends and runs the three Workers in one `wrangler dev` on
<http://localhost:4200>, as they run in production: pages render on the server,
and `/api` and `/admin` reach the API through the service binding. It reads the
same local database and bucket as `bun run dev`.

## Commands

Run from the repository root.

| Command                  | What it does                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `bun run setup`          | Write `.env` and `.dev.vars`, install dependencies, reset the data                                      |
| `bun run reset`          | Replace the local database and bucket with the sample data                                              |
| `bun run reset:remote`   | Replace the deployed database and bucket with the sample data                                           |
| `bun run dev`            | API on port 3000 and `ng serve` on port 4200                                                            |
| `bun run preview`        | Production build of the three Workers on port 4200                                                      |
| `bun run check`          | Lint, typecheck, test, build and `styles:classes`, as CI runs them                                      |
| `bun run styles:classes` | Fail on a template class out of its component's style reach, an unused global class, or a utility class |
| `bun run test`           | Web tests (vitest) and API tests (`bun test`)                                                           |
| `bun run typecheck`      | `tsc --noEmit`, and `astro check` for the site                                                          |
| `bun run lint`           | oxlint, oxfmt `--check`, the icon subset and a gitleaks scan                                            |
| `bun run fix`            | Apply safe oxlint fixes and format with oxfmt                                                           |
| `bun run build`          | The Astro and Angular builds and a `wrangler deploy --dry-run` of the API                               |

`bun --filter api start` and `bun --filter web start` start one app.

## Start over

```sh
rm -rf apps/api/.wrangler/state
bun run setup
```

Settings are in [configuration](configuration.md). Checks and conventions for a
change are in [contributing](../.github/CONTRIBUTING.md).
