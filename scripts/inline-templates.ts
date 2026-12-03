#!/usr/bin/env bun
// Fails when a component's inline template reaches 20 lines (docs/architecture.md, A dashboard form).
import { Glob } from "bun";

const app = new URL("../apps/web/src/app/", import.meta.url).pathname;
const MAX_LINES = 19;
const TEMPLATE = /\btemplate:\s*`([^`]*)`/g;

const problems: string[] = [];
for await (const file of new Glob("**/*.ts").scan(app)) {
  if (file.endsWith(".spec.ts")) continue;
  const text = await Bun.file(app + file).text();
  for (const m of text.matchAll(TEMPLATE)) {
    const lines = m[1].trim().split("\n").length;
    if (lines > MAX_LINES) problems.push(`${file}: ${lines}-line inline template; move it to a .html file`);
  }
}

for (const problem of problems.toSorted()) console.error(problem);
process.exit(problems.length ? 1 : 0);
