# Authorization

Everything under `/admin` except `/admin/auth/login` and `/admin/auth/logout`
needs a signed-in member. The public API (`/api/*`) needs nothing.

## Sign in and out

```console
$ curl -i -c cookies.txt -X POST http://localhost:3000/admin/auth/login \
    -H 'Content-Type: application/json' \
    -d '{"email":"admin@unmsm.edu.pe","password":"<SEED_PASSWORD>"}'
HTTP/1.1 200 OK
...
{"user":{"id":1,"email":"admin@unmsm.edu.pe","roleCode":"administrator", ... "capabilities":["news.read","news.write", ...]}}

$ curl -b cookies.txt http://localhost:3000/admin/dashboard/summary
```

A successful login creates a row in the `session` table and sets the `sid`
cookie: `HttpOnly`, `SameSite=Strict`, `Secure` when `NODE_ENV` is `production`.
The cookie is in [`middleware/session.ts`](../apps/api/middleware/session.ts);
the session rows are in
[`services/session.ts`](../apps/api/services/session.ts).

| Limit        | Value                                                    |
| ------------ | -------------------------------------------------------- |
| Lifetime     | 8 hours from login                                       |
| Idle timeout | 2 hours since the last request. Every request resets it. |

A missing, unknown or expired session gets a 401 `unauthorized` error with the
message `Unauthorized` or `Session expired`. An unknown email and a wrong
password both get a 401 `unauthorized` error with the message
`Invalid credentials`. All errors have the [envelope](api.md#errors).

One visitor address gets 10 sign-in attempts a minute, right or wrong. After
that the API answers 429 `rate_limited` before it reads the account. The
password reset request and the contact form have the same limit, each counted on
its own. An endpoint takes the limit with `limited: true` in its contract
([`middleware/rate-limit.ts`](../apps/api/middleware/rate-limit.ts)). The
`visitor_calls` table holds the counts, because Cloudflare's rate limit binding
counts late: live, it let 60 sign-ins through in 27 seconds.

`POST /admin/auth/logout` deletes the session and answers `204` with
`Clear-Site-Data: "cookies","storage"`. Login and logout are the only `/admin`
paths that skip the session check
([`middleware/auth-exempt.ts`](../apps/api/middleware/auth-exempt.ts)).
Passwords are stored as scrypt hashes (`N=16384, r=8, p=5`, a random salt per
password) in `scrypt$N$r$p$salt$key` form
([`lib/password.ts`](../apps/api/lib/password.ts)). Each hash records its own
parameters, so verification keeps working if the cost changes.

The API allows CORS with credentials for one origin, `FRONTEND_URL`
([configuration](configuration.md)).

## Roles and permissions

Each member has one role. Permissions are fixed per role in
[`authz/permissions.ts`](../apps/api/authz/permissions.ts).

| Permission                                | administrator | researcher | visitor |
| ----------------------------------------- | :-----------: | :--------: | :-----: |
| `news.read`, `news.write`                 |      yes      |    yes     |         |
| `projects.read`, `projects.write`         |      yes      |    yes     |         |
| `publications.read`, `publications.write` |      yes      |    yes     |         |
| `members.read`, `members.write`           |      yes      |            |         |
| `content.read`, `refs.read`               |      yes      |    yes     |   yes   |
| `content.write`, `refs.write`             |      yes      |            |         |
| `analytics.read`, `analytics.write`       |      yes      |            |         |
| `email.read`, `email.write`               |      yes      |            |         |
| `account.self.read`, `account.self.write` |      yes      |    yes     |   yes   |

`content` covers the group pages, research lines, methods, equipment, software
and file uploads. `refs` covers the reference data under `/admin/ref` and the
author search. Every role reads both, because the news, project and publication
forms fill their choices from them.

The login response and `GET /admin/account/me` list the member's permissions as
`capabilities`. The dashboard menu shows entries according to that list
([`shell.layout.html`](../apps/web/src/app/dashboard/shell/shell.layout.html)).
The API enforces the permissions itself.

## How routes check permissions

[`middleware/authz.ts`](../apps/api/middleware/authz.ts) provides the guards:

- `loadActor` runs on `/admin`, except login and logout. It loads the member
  behind the session and puts `{ id, roleCode, role, isActive }` on the request.
  It answers 401 if the member no longer exists and 403 if the member's role is
  unknown.
- `requirePermission(permission)` answers a 403 `forbidden` error unless the
  actor holds the permission.

Each admin endpoint names its permission in the endpoint tables of
[`packages/contracts/src/api/admin.ts`](../packages/contracts/src/api/admin.ts).
`routes()` in [`http/bind.ts`](../apps/api/http/bind.ts) puts
`requirePermission` in front of the handler of every endpoint that names one.
Login and logout name none.

`can()` in [`authz/policy.ts`](../apps/api/authz/policy.ts) grants the
`account.self.*` permissions to every signed-in member, whatever their role. The
`/admin/account` endpoints act on the caller's own record, so they take no
member id.

`/admin/account/publications` lets a member without `publications.write` keep
their own work up to date. The main author is the first one on the list.
[`authz/own-publication.ts`](../apps/api/authz/own-publication.ts) holds the
rules:

- An author can read the publication. Anyone else gets 404.
- Only the main author can update it, and must stay the main author. The type of
  publication cannot change.
- A member can create a thesis with themselves as main author, and no other
  type.
- There is no delete. A coordinator or researcher does it.

When `requirePermission` answers 403, it writes one JSON line with
`console.warn`: `"type":"authz_denied"`, `actorId`, `role`, `path`, `method`,
`permission` and `reason`. The 401 and 403 answers of `requireSession` and
`loadActor` are not logged.

## Password reset

Three public endpoints under `/api/email` implement the emailed reset:

| Endpoint                       | Behavior                                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `POST /password-reset/request` | Emails a link with a random token valid for 24 hours. Answers `{"status":1}` whether or not the email is registered.   |
| `POST /password-reset/verify`  | Answers `{"status":1}` if the token is valid, else 400.                                                                |
| `POST /password-reset/confirm` | Sets a new password of at least 8 characters, spends the token and ends the member's sessions. Invalid token gets 400. |

The token reaches the member only in that email. No response carries it, and
only its SHA-256 digest is stored, in `password_reset`, one row per member. A
new request replaces the previous token. The lookup and the send run after the
response, so a registered and an unknown address are answered alike in time. The
scheduled sweep deletes expired rows.

Any password change, by the member or by an administrator
(`PUT /admin/members/:id/password`), ends all of the member's sessions and voids
an outstanding reset link. The one exception is a member who changes their own
password while signed in: the session that made the change stays.

Without email configured ([email](email.md)) the request endpoint answers `503`
and stores no token.

A signed-in member changes their own password with
`PUT /admin/account/password`, which takes `currentPassword` and `password`. A
wrong current password gets 400 with `details` naming `currentPassword`, and
nothing changes. A member with `members.write` sets another member's password
with `PUT /admin/members/:id/password`. That route answers 403 for the caller's
own id, so a stolen session cannot change its owner's password.
