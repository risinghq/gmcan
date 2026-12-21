# Database

The API stores data in Cloudflare D1, which speaks the SQLite dialect. It
reaches the database through Kysely with a small D1 dialect
([`db/d1.ts`](../apps/api/db/d1.ts),
[`db/client.ts`](../apps/api/db/client.ts)). The binding is `DB` in
[`wrangler.jsonc`](../apps/api/wrangler.jsonc). Locally, `wrangler dev` emulates
D1 in `apps/api/.wrangler/state`.

## Migrations

The schema is the SQL files in [`apps/api/migrations`](../apps/api/migrations),
applied in order and recorded by wrangler:

```sh
bun run --filter api migrate          # the local database
bun run --filter api migrate:remote   # the deployed database
```

To change the schema, add the next numbered file (`<number>_<name>.sql`, after
the highest in the directory), then run `bun run schema`. It migrates an
in-memory database and writes [`db/schema.ts`](../apps/api/db/schema.ts), the
types of the queries, from it. A test fails while that file is stale. CI fails a
pull request that edits, renames or deletes an applied migration, because
production would never run the edit.

While the data is disposable, a pull request may rewrite the migrations instead,
for example to squash them into one. Label it `schema-reset`, which skips that
check. The deploy of a push that edits, renames or deletes a migration runs the
remote reset instead of applying migrations ([sample data](#sample-data)): it
drops every table, including the migration record, applies the files from the
start and loads the sample data.

## Transactions

D1 has no interactive transactions, so `db.transaction()` throws. Write a
multi-statement change as one batch with `atomic()` from
[`db/client.ts`](../apps/api/db/client.ts): the queries run in order in one
implicit transaction, and any failure rolls all of them back. A statement that
needs the id of a row inserted earlier in the batch uses `lastInsertId(table)`,
and the caller reads ids back with `insertedId(results, index)`. A batch cannot
branch on an earlier result, so decide in code before building it.

Every query is one network round trip to the database, and D1 runs queries one
at a time, so reads that run in parallel gain nothing from `Promise.all`. When a
request knows several reads up front, pass the query builders (without
`.execute()`) to `readBatch()` from [`db/client.ts`](../apps/api/db/client.ts).
It sends them as one batch and returns each query's rows in order, as
`getLookupData` does for the twelve lists of `/api/lookup`. The batch belongs to
one request, and if one read in it fails, the whole call rejects. A read that
needs an earlier result cannot join a batch, so fetch what a response needs in
as few dependent steps as you can.

D1 allows 100 bound parameters per statement. Insert many rows with
[`insertInChunks`](../apps/api/db/seed/chunks.ts).

## Sample data

The migrations insert one row, the content version in `site_state`. The seed
fills the `locale` table, the lookup tables (genders, prefixes, roles, member,
publication and news kinds, currencies), the research group, its research lines,
methods, equipment and software, members, news, journals, universities, events,
a project and publications, then uploads sample files to R2 and points their
slots at them ([assets](assets.md)).

```sh
bun run reset          # the local database and bucket
bun run reset:remote   # the deployed database and bucket
```

Both read `SEED_PASSWORD` from the root `.env` and give it to every sample
member. The sample data is in [`db/seed/data`](../apps/api/db/seed/data); every
member email is on `gmcan.dev`.

`reset` deletes `apps/api/.wrangler/state`, applies the migrations and seeds.
`reset:remote` seeds a scratch copy the same way, then drops every table of the
deployed database, applies the migrations, and loads the copy's rows with
`wrangler d1 execute --remote`. It uploads the files with
`wrangler r2 object put --remote` and deletes the old objects the new rows no
longer name. Both print the accounts to sign in with.

## Tables

[`db/schema.ts`](../apps/api/db/schema.ts) declares one TypeScript interface per
table, and the `Database` interface that Kysely uses to type queries.
[`scripts/schema.ts`](../apps/api/scripts/schema.ts) writes it: a
`check (col in ('a', 'b'))` becomes a union type, a column that references a
checked column takes that union, and an autoincrement key or a column with a
default is `Generated`. Groups:

| Group        | Tables                                                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Lookups      | `locale`, `gender`, `prefix`, `role`, `member_type`, `publication_kind`, `news_kind`, `thesis_kind`, `currency`, `funding_source` |
| Content      | `news`, `publication`, `journal_article`, `conference_paper`, `thesis`, `project`, `event`, `journal`, `university`               |
| Group pages  | `research_group`, `research_line`, `method`, `equipment`, `software`, `about`                                                     |
| People       | `member`, `session`, `password_reset`, and the links `member_group`, `project_member`, `publication_author`                       |
| Files        | `asset` and `asset_audit`. An owner points at a file through a `<slot>AssetId` column ([assets](assets.md#owners-and-slots))      |
| Translations | `<table>_translation` for each table with localized text                                                                          |
| Search       | `news_fts`, an FTS5 virtual table kept current by triggers. It is not in `schema.ts`; a migration creates it.                     |
| Site         | `site_state`, one row whose `contentVersion` changes on every admin write ([caching](caching.md#content-version))                 |

Dates are stored as `YYYY-MM-DD` text, and `createdAt` and `updatedAt` as ISO
8601 timestamps. Flags such as `member.isActive` are integers, 0 or 1. The
checks on each column are in [Data contracts](contracts.md).

## News search

`news_fts` indexes the title, summary, body text, author name and kind name of
each news translation, one row per locale. The body is HTML, so each write also
stores its plain text in `news_translation.bodyText`, and the index reads that.
Triggers on `news_translation`, `news`, `member` and `news_kind_translation`
keep it in step with edits.

[`lib/fts.ts`](../apps/api/lib/fts.ts) turns user input into a word-prefix
match. It quotes each word, so FTS5 operators in the input are plain text.
Matching ignores diacritics. Global search over publications, members and
projects loads the public list and matches it in TypeScript with `matchesQuery`,
because `LIKE` treats "García" and "Garcia" as different words; only news uses
FTS5.
