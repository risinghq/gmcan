#!/usr/bin/env bun
// Shows which step each page of a deployed site waits on. See docs/observability.md.
/* oxlint-disable no-await-in-loop -- parallel requests would wait for each other and distort the times */
import { parseArgs } from "node:util";

import { parseTiming, TIMING_HEADER } from "../packages/contracts/src/timing.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { samples: { type: "string", default: "10" }, json: { type: "boolean", default: false } },
});
const [origin, ...given] = positionals;
if (!origin) {
  console.error("usage: bun scripts/timing.ts <origin> [path...] [--samples 10] [--json]");
  process.exit(2);
}

const paths = given.length ? given : ["/", "/publications", "/projects", "/news", "/members", "/about"];
const samples = Number(values.samples);

interface Row {
  path: string;
  cache: string;
  step: string;
  start: number;
  duration: number;
  slowest: number;
  seen: number;
  note?: string;
}

function median(numbers: number[]): number {
  return numbers.toSorted((a, b) => a - b)[Math.floor(numbers.length / 2)]!;
}

/** Requests a page and returns its steps, with the time the visitor waited as `visitor`. */
async function sample(url: URL) {
  const start = performance.now();
  const response = await fetch(url);
  const waited = performance.now() - start;
  await response.arrayBuffer();
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}, cf-ray ${response.headers.get("cf-ray")}`);
  }
  const steps = parseTiming(response.headers.get(TIMING_HEADER));
  return {
    cache: response.headers.get("X-Cache") ?? "none",
    steps: [{ name: "visitor", start: 0, duration: waited, note: undefined }, ...steps],
  };
}

function summarize(path: string, cache: string, runs: Awaited<ReturnType<typeof sample>>[]): Row[] {
  const steps = Map.groupBy(
    runs.flatMap((run) => run.steps),
    (step) => step.name,
  );
  const rows = Array.from(steps, ([step, seen]) => ({
    path,
    cache,
    step,
    start: median(seen.map((one) => one.start)),
    duration: median(seen.map((one) => one.duration)),
    slowest: Math.max(...seen.map((one) => one.duration)),
    seen: seen.length,
    note: seen[0]!.note,
  }));
  return rows.toSorted((a, b) => a.start - b.start || b.duration - a.duration);
}

/** A query string no one used before misses the cache. The same URL again hits it. */
async function measure(path: string): Promise<Row[]> {
  const runs = [];
  for (let index = 0; index < samples; index += 1) {
    const url = new URL(path, origin);
    url.searchParams.set("timing", crypto.randomUUID());
    runs.push(await sample(url), await sample(url));
  }
  return [...Map.groupBy(runs, (run) => run.cache)].flatMap(([cache, group]) => summarize(path, cache, group));
}

const rows: Row[] = [];
for (const path of paths) rows.push(...(await measure(path)));

if (values.json) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  for (const [title, group] of Map.groupBy(rows, (row) => `${row.path}  ${row.cache}`)) {
    console.log(
      `\n${title}\n${"step".padEnd(36)}${"start".padStart(7)}${"median".padStart(8)}${"slowest".padStart(9)}  seen`,
    );
    for (const row of group) {
      const numbers = [
        row.start.toFixed(0).padStart(7),
        row.duration.toFixed(0).padStart(8),
        row.slowest.toFixed(0).padStart(9),
      ];
      console.log(`${row.step.padEnd(36)}${numbers.join("")}  ${row.seen}${row.note ? `  ${row.note}` : ""}`);
    }
  }
}
