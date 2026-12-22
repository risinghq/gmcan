# Observability

How to see which step a request waits on, and how to find the cause of a
failure. For comparing two versions of the code, see
[Measure performance](measure-performance.md).

## The steps of one request

A page request crosses up to three Workers and the database:

```text
browser → gmcan-web → gmcan-site → gmcan-api → D1
```

`gmcan-web` answers every request with a `Server-Timing` header that lists the
steps it waited on. Open the browser's network panel, choose the request and
read the Timing tab, or run:

```sh
curl -sD - -o /dev/null https://gmcan-web.empirical.workers.dev/ | grep -i server-timing
```

Each step has a duration (`dur`) and the moment it began (`start`), in
milliseconds. A dot means "inside": `site.home.db` is the database time of the
`home` read that the site Worker made.

| Step          | What was waited on                                                 |
| ------------- | ------------------------------------------------------------------ |
| `version`     | The [content version](caching.md#content-version); zero when known |
| `cache`       | The data center's cache                                            |
| `site`        | The site Worker, from call to answer                               |
| `site.<read>` | One API read made by the page, named after its route               |
| `….db`        | Time with a D1 call open, with the number of calls and of rounds   |
| `….total`     | The inner Worker's own time                                        |
| `angular`     | A page rendered by Angular                                         |
| `api`         | An API request passed through, or an uploaded file                 |
| `total`       | All of `gmcan-web`                                                 |

- **Network between two Workers** is a step minus its own total: `site.home`
  minus `site.home.total`.
- **Reads that wait for each other** have a `start` after the end of the
  previous one. Reads that begin together share a `start`.
- **Dependent queries** show as rounds. Each round is one trip to D1.
- A Worker's clock stands still while it computes, so an inner `total` holds
  waiting only. The step around the Worker holds computing too.

The admin API and the email routes report no steps. The number of database calls
would tell a stranger whether an address is registered. Use traces for them.

## Measure the pages

[`scripts/timing.ts`](../scripts/timing.ts) requests pages with a new query
string, which misses the cache, then the same URL again, which hits it. It
prints the median and the slowest time per step.

```sh
bun scripts/timing.ts https://gmcan-web.empirical.workers.dev
bun scripts/timing.ts https://gmcan-web.empirical.workers.dev /members --samples 20
```

`visitor` is the time measured on your machine, network included.

## Traces

The three Workers record a trace of every request. It covers what the header
leaves out: admin and email requests, each SQL statement with its rows read,
background refreshes, and requests that failed. In the Cloudflare dashboard,
open the Worker, then Observability, then Traces. The free plan keeps seven
days.

## Find the cause of a failure

- **From an API error**: the answer's `traceId` is on the log entry of the
  unexpected error, with its method, path and stack. Search the logs of
  `gmcan-api` for it.
- **From a failed page**: the log entry of `gmcan-site` names the API read that
  failed and its `traceId`.
- **From any response**: the `cf-ray` header identifies the request. The smoke
  check prints it for each page that fails.
- **Stale pages**: `gmcan-web` logs a content version it could not read and a
  background refresh that answered 500 or above.
