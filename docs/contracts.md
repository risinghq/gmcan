# Data contracts

Each rule below holds at every layer that touches the value: the zod schema in
[`packages/contracts`](../packages/contracts), the column in
[`migrations/0001_init.sql`](../apps/api/migrations/0001_init.sql), and the
admin form in `apps/web`. Each section names the test that enforces it.

## Requests and responses

Each endpoint is one entry in the tables of
[`packages/contracts/src/api`](../packages/contracts/src/api): its method, path,
permission, and the schemas of its params, query, body and response. `routes()`
in [`http/bind.ts`](../apps/api/http/bind.ts) binds a handler to each entry. It
validates the input with [`http/validate.ts`](../apps/api/http/validate.ts), and
input that fails answers 400 `invalid_request` ([API errors](api.md#errors)). It
writes the handler's result through `respond()` in
[`http/respond.ts`](../apps/api/http/respond.ts), which parses it with the
response schema, strips undeclared keys, and turns a body that breaks its
contract into a 500. [`respond.test.ts`](../apps/api/test/respond.test.ts) fails
when a route calls `c.json()` directly.

The web calls the API through `ApiClient` in
[`api-client.ts`](../apps/web/src/app/shared/services/api-client.ts) with a
route from `@gmcan/contracts/routes`. A route is a table entry without its
schemas, so the browser bundle carries no zod for it, and its type still carries
the entry's request and response. `bun run routes` writes
[`routes.ts`](../packages/contracts/src/routes.ts) from the tables.
[`web-endpoints.test.ts`](../apps/api/test/web-endpoints.test.ts) fails when
`routes.ts` differs from the tables or the app does not serve a route.

## Text

Displayed text is never blank. A required text column is `not null` with
`check (trim(col) <> '')`, and the schemas use `TextSchema`, a trimmed string of
at least one character. An optional value that is absent is `null`, never `''`,
and no column defaults to `''`.

[`required-text.test.ts`](../apps/api/test/required-text.test.ts) inserts blank
and missing values and expects the database to refuse them.

## Formats

| Value    | Schema                                 | Column check                                            |
| -------- | -------------------------------------- | ------------------------------------------------------- |
| Date     | `DateSchema`, `YYYY-MM-DD`             | `col is date(col)`: a real calendar day, or null        |
| DOI      | `DoiSchema`, `10.<registrant>/<id>`    | starts `10.`, holds a `/`, no space, no resolver prefix |
| Link     | `LinkSchema`, an `http` or `https` URL | starts `http://` or `https://` and has a host           |
| Password | `PasswordSchema`, 8 to 256 characters  | the column holds the hash                               |

`createdAt` and `updatedAt` are ISO 8601 timestamps that the API writes. The
schemas live in
[`public/common.ts`](../packages/contracts/src/public/common.ts).

`required-text.test.ts` and
[`admin-create.test.ts`](../apps/api/test/admin-create.test.ts) test the date,
DOI and link rules.
[`password-change.test.ts`](../apps/api/test/password-change.test.ts) sends a
short password to each endpoint that sets one and expects a 400.

## Codes

A code column references its lookup table. Each lookup table except `locale`
checks its codes against the matching enum in `public/common.ts`. A state column
with no lookup table (`news.statusCode`, `project.statusCode`,
`asset_audit.action`) checks its values inline. `bun run schema` turns each
check into a union in [`db/schema.ts`](../apps/api/db/schema.ts), so a query
that writes an unknown code does not compile.

## Forms

The admin forms validate with the contract schemas, not with copies.
`optionalText(schema)` in
[`text-fields.ts`](../apps/web/src/app/dashboard/forms/text-fields.ts) accepts a
blank field or a value the schema parses. Password fields use
`PASSWORD_MIN_LENGTH`.

## HTML

The API stores rich text as the editor sends it, so each app cleans it when it
prints it.

- `apps/web` uses `[innerHTML]`, which Angular sanitizes. The lint config
  ([`.oxlintrc.json`](../.oxlintrc.json)) forbids `DomSanitizer` there, except
  in the icon component, which trusts its own compiled SVG.
- `apps/site` uses `set:html`, which cleans nothing. Pass rich text through
  `richText()` ([`rich-text.ts`](../apps/site/src/lib/rich-text.ts)) first.

## Queries

A listing runs the same number of queries for 3 rows and for 25
([`query-count.test.ts`](../apps/api/test/query-count.test.ts)). Reads that a
request knows up front go in one `readBatch()`, and a multi-statement write is
one `atomic()` batch ([Transactions](database.md#transactions),
[`read-batching.test.ts`](../apps/api/test/read-batching.test.ts)).
