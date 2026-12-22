# API

The API is a Hono app, a Cloudflare Worker that listens on port 3000 under
`wrangler dev`. [`app.ts`](../apps/api/app.ts) mounts every route; each resource
is one file under [`routes/`](../apps/api/routes). Responses are JSON unless
noted. Translated text in the public content endpoints follows `Accept-Language`
([localization](localization.md)).

```console
$ curl -s 'http://localhost:3000/api/search?q=nano&types=news' | head -c 160
{"publications":[],"members":[],"news":[{"id":56,"title":"Diseño y simulación de nanomateriales: Fundamento teórico y aplicaciones", ...
```

## Public endpoints

These endpoints require no sign-in. All paths start with `/api`.

| Endpoint                                      | Returns                                                                           |
| --------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET /home`                                   | What the home page shows: recent items, counts, lines, methods, services          |
| `GET /publications`                           | Publications. Filters: `kindCode`, `event`, `journal`, `university`               |
| `GET /publications/:id`                       | One publication with its authors and file links                                   |
| `GET /members`, `GET /members/:slug`          | Members, and one profile with projects and publications                           |
| `GET /projects`, `GET /projects/:id`          | Projects. Filter: `statusCode` (`planned`, `active`, `completed`, `archived`)     |
| `GET /news`                                   | Paged news. See below                                                             |
| `GET /news/:slug`                             | One news item with its body                                                       |
| `GET /analytics`                              | The identifiers of the visit counters, null for each one that is off              |
| `GET /events`, `GET /events/:id`              | Conferences and workshops                                                         |
| `GET /research-lines`, `GET /methods`         | Research lines and methods, each also at `/:id`                                   |
| `GET /software`, `GET /equipment`             | Software and computing equipment                                                  |
| `GET /group`, `GET /group/:id/about`          | The research group's page text, and its about section                             |
| `GET /group/:groupId/software`                | The software of one group                                                         |
| `GET /group/:groupId/equipment`               | The equipment of one group                                                        |
| `GET /lookup`                                 | Reference lists the pages need (kinds, types, journals, and so on)                |
| `GET /search?q=&types=`                       | Search across publications, members, news and projects                            |
| `GET /assets/:id`, `GET /assets/:id/download` | A file ([assets](assets.md))                                                      |
| `GET /content-version`                        | The version the edge cache keys on ([caching](caching.md#content-version))        |
| `POST /email/contact`                         | Emails a membership request. Body: `name`, `reason`, `email`, `phone`             |
| `POST /email/password-reset/*`                | `request`, `verify`, `confirm` ([authorization](authorization.md#password-reset)) |

A news item and a member are addressed by slug. The slug is made once, when the
row is created: from the Spanish title of a news item, or a member's first and
last name, with a `-2`, `-3` suffix when it is taken. An edit keeps it, so a
shared link stays valid. The slug of a news draft follows its title until it is
published, since nobody has the link yet. A malformed slug is a `400`, an
unknown one a `404`.

`GET /news` takes `q`, `newsKindId`, `year`, `sortBy` (`publishedAt` or
`title`), `sortOrder` (`asc` or `desc`), `page` (default 1) and `pageSize`
(default 10). It lists `published` items only and answers
`{ items, kinds, years, total, page, pageSize }`. `kinds` is every category with
its count under the same search and year. The query schema is in
[`packages/contracts/src/public/news.ts`](../packages/contracts/src/public/news.ts).

Public endpoints never return a member's dni, email, birth date or gender.
`GET /group` returns only the group's own contact email.

`GET /search` needs `q` of at least 2 characters after trimming; with less it
answers four empty lists. `types` is a comma-separated subset of
`publications,members,news,projects` and defaults to all four.

## Admin endpoints

All paths start with `/admin`. Every path except `/auth/login` and
`/auth/logout` needs the `sid` cookie ([authorization](authorization.md)).
Writes use JSON bodies. An endpoint that takes a file is multipart: the JSON
body in the `data` field and the file in `file`
([assets](assets.md#save-a-record-with-its-file)).

| Path              | Permission (read / write)                  | Resource                                                                                                                                                           |
| ----------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/auth`           | none                                       | `POST /login`, `POST /logout`                                                                                                                                      |
| `/account`        | `account.self.read` / `account.self.write` | `GET /me`, `GET` and `PUT /profile`, `PUT /profile/photo`, `GET /profile/publishability`, `PUT /password`, `POST /publications`, `GET` and `PUT /publications/:id` |
| `/dashboard`      | `analytics.read`                           | `GET /summary`: counts of members and publications by type                                                                                                         |
| `/analytics`      | `analytics.read` / `analytics.write`       | `GET` and `PUT /`: the identifiers of the visit counters                                                                                                           |
| `/email`          | `email.read` / `email.write`               | `GET` and `PUT /`: the address that receives membership requests                                                                                                   |
| `/news`           | `news.read` / `news.write`                 | Paged list with filters, get, create, update, delete                                                                                                               |
| `/publications`   | `publications.read` / `publications.write` | List, get, create, update, delete, `PUT /:id/authors`                                                                                                              |
| `/projects`       | `projects.read` / `projects.write`         | List, create, update, delete, `PUT /:id/end`, `PUT /:id/restart`, `GET` and `POST /:id/members`, `DELETE /:id/members/:memberId`                                   |
| `/members`        | `members.read` / `members.write`           | List, get, create, update, delete, publishability, email check, author search, `PUT /:id/password`                                                                 |
| `/research-lines` | `content.read` / `content.write`           | List, get, create, update, delete                                                                                                                                  |
| `/methods`        | `content.read` / `content.write`           | List, get, create, update, delete                                                                                                                                  |
| `/group`          | `content.read` / `content.write`           | Group page text, about section, software, equipment                                                                                                                |
| `/assets`         | `content.read` / `content.write`           | `PUT`, `DELETE` ([assets](assets.md))                                                                                                                              |
| `/events`         | `refs.read` / `refs.write`                 | List, get, create, update, delete                                                                                                                                  |
| `/ref/*`          | `refs.read` / `refs.write`                 | Reference data: genders, prefixes, roles, member, publication, thesis and news kinds, journals, universities, funding sources, currencies                          |

Create endpoints answer `201 { "id": <number> }`. Update and delete answer
`{ "status": 1 }`.

## Errors

Every error answer of the API, from a route, a guard, the validator or an
unknown path, has the envelope defined in
[`packages/contracts/src/common/error.ts`](../packages/contracts/src/common/error.ts):

```json
{
  "ok": false,
  "error": {
    "code": "not_found",
    "status": 404,
    "message": "Not found",
    "traceId": "…"
  }
}
```

Code throws an `AppError` with a code and no status (`invalidRequest`,
`unauthorized`, `forbidden`, `notFound` in
[`lib/errors/app-error.ts`](../apps/api/lib/errors/app-error.ts)). `onError` and
`onNotFound` in [`middleware/error.ts`](../apps/api/middleware/error.ts) turn it
into the envelope, and the status table there is the only place that maps a code
to its HTTP status. Input that fails validation answers 400 `invalid_request`
with the zod issues in `details`.

`code` is one of `invalid_request`, `unauthorized`, `forbidden`, `not_found`,
`conflict`, `in_use` (a delete of a record others refer to),
`invariant_violation`, `rate_limited` (429, [too many calls](authorization.md)),
`internal_error`, `upstream_failure` (502) and `unavailable` (503, email is not
configured). `traceId` is a fresh UUID per error response, and the log entry of
an unexpected error carries it
([Observability](observability.md#find-the-cause-of-a-failure)). The web app
turns the envelope into its error page
([`shared/errors/app-error.ts`](../apps/web/src/app/shared/errors/app-error.ts)).
