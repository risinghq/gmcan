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

async function detailPage(list: string, page: string): Promise<string[]> {
  const response = await fetch(`${origin}${list}`);
  if (!response.ok) throw new Error(failedStatus(list, response));

  const body = (await response.json()) as { slug: string }[] | { items: { slug: string }[] };
  const [first] = Array.isArray(body) ? body : body.items;
  return first ? [`${page}/${first.slug}`] : [];
}

async function pages(): Promise<string[]> {
  const details = await Promise.all([
    detailPage("/api/news?pageSize=1", "/news"),
    detailPage("/api/members?pageSize=1", "/members"),
  ]);
  return [...STATIC_PAGES, ...details.flat()];
}

/** The cf-ray finds the request's trace. See docs/observability.md. */
function failedStatus(path: string, { status, headers }: Response): string {
  return `${path}: status ${status}, cf-ray ${headers.get("cf-ray")}, waited on ${headers.get("Server-Timing")}`;
}

async function problem(path: string): Promise<string | undefined> {
  const response = await fetch(`${origin}${path}`);
  if (response.status !== 200) return failedStatus(path, response);

  const headings = (await response.text()).match(/<h1[\s>]/g)?.length ?? 0;
  if (headings !== 1) return `${path}: ${headings} h1 elements`;
}

async function missingPageProblem(): Promise<string | undefined> {
  const response = await fetch(`${origin}/no-such-page`);
  if (response.status !== 404) return `${failedStatus("/no-such-page", response)}, expected 404`;
}

const paths = await pages();
const problems = (await Promise.all([...paths.map(problem), missingPageProblem()])).filter(Boolean);

for (const line of problems) console.error(line);
console.log(`${paths.length + 1 - problems.length}/${paths.length + 1} pages passed`);
process.exit(problems.length ? 1 : 0);
