#!/usr/bin/env bun
// Fetches every public page from a deployed site and fails unless each renders on the server with one h1.
// See docs/deploy.md.
const origin = process.argv[2]?.replace(/\/$/, "");
if (!origin) {
  console.error("usage: bun scripts/smoke.ts <origin>");
  process.exit(2);
}

const STATIC_PAGES = [
  "/",
  "/publications",
  "/projects",
  "/news",
  "/members",
  "/join-us",
  "/about",
  "/about/research-lines",
  "/about/methods",
  "/about/facilities",
  "/about/future-work",
];

/** The previous version of a Worker can still answer for some seconds after a deploy. */
const SETTLE_MS = 30_000;
const RETRY_MS = 3_000;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Runs a check until it passes or the deploy has had time to settle. */
async function settled<T>(check: () => Promise<T>, deadline = Date.now() + SETTLE_MS): Promise<T> {
  try {
    return await check();
  } catch (error) {
    if (Date.now() + RETRY_MS > deadline) throw error;
    console.log(`Trying again: ${messageOf(error)}`);
    await Bun.sleep(RETRY_MS);
    return settled(check, deadline);
  }
}

async function detailPage(list: string, page: string): Promise<string[]> {
  const response = await fetch(`${origin}${list}`);
  if (!response.ok) throw new Error(failedStatus(list, response));

  const body = (await response.json()) as { slug: string }[] | { items: { slug: string }[] };
  const [first] = Array.isArray(body) ? body : body.items;
  return first ? [`${page}/${first.slug}`] : [];
}

async function pages(): Promise<string[]> {
  const details = await Promise.all([
    settled(() => detailPage("/api/news?pageSize=1", "/news")),
    settled(() => detailPage("/api/members?pageSize=1", "/members")),
  ]);
  return [...STATIC_PAGES, ...details.flat()];
}

/** The cf-ray finds the request's trace. See docs/observability.md. */
function failedStatus(path: string, { status, headers }: Response): string {
  return `${path}: status ${status}, cf-ray ${headers.get("cf-ray")}, waited on ${headers.get("Server-Timing")}`;
}

async function checkPage(path: string): Promise<void> {
  const response = await fetch(`${origin}${path}`);
  if (response.status !== 200) throw new Error(failedStatus(path, response));

  const headings = (await response.text()).match(/<h1[\s>]/g)?.length ?? 0;
  if (headings !== 1) throw new Error(`${path}: ${headings} h1 elements`);
}

async function checkMissingPage(): Promise<void> {
  const response = await fetch(`${origin}/no-such-page`);
  if (response.status !== 404) throw new Error(`${failedStatus("/no-such-page", response)}, expected 404`);
}

const paths = await pages();
const checks = [...paths.map((path) => () => checkPage(path)), checkMissingPage];
const results = await Promise.allSettled(checks.map((check) => settled(check)));
const problems = results.filter((result) => result.status === "rejected");

for (const { reason } of problems) console.error(messageOf(reason));
console.log(`${checks.length - problems.length}/${checks.length} pages passed`);
process.exit(problems.length ? 1 : 0);
