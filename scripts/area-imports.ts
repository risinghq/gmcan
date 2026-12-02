#!/usr/bin/env bun
// Fails when a web file imports from an area its own area may not reach (docs/architecture.md, Web).
import { dirname, relative, resolve } from "node:path";

import { Glob } from "bun";

const app = new URL("../apps/web/src/app/", import.meta.url).pathname;
const AREAS = ["public", "dashboard", "auth", "shared"] as const;
type Area = (typeof AREAS)[number];

const ALLOWED: Record<Area, readonly Area[]> = {
  shared: ["shared"],
  public: ["public", "shared"],
  auth: ["auth", "shared"],
  dashboard: ["dashboard", "public", "shared"],
};

const SPECIFIER = /\bfrom\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;

function areaOf(pathInApp: string): Area | null {
  const top = pathInApp.split("/")[0];
  return (AREAS as readonly string[]).includes(top) ? (top as Area) : null;
}

function targetInApp(file: string, specifier: string): string | null {
  if (specifier.startsWith("@app/")) return specifier.slice("@app/".length);
  if (!specifier.startsWith(".")) return null;
  const target = relative(app, resolve(app, dirname(file), specifier));
  return target.startsWith("..") ? null : target;
}

const problems: string[] = [];
for await (const file of new Glob("**/*.ts").scan(app)) {
  const from = areaOf(file);
  if (from === null) continue;
  const text = await Bun.file(app + file).text();
  for (const m of text.matchAll(SPECIFIER)) {
    const specifier = m[1] ?? m[2];
    const target = targetInApp(file, specifier);
    const to = target === null ? null : areaOf(target);
    if (to !== null && !ALLOWED[from].includes(to)) problems.push(`${file}: ${from}/ imports ${specifier}`);
  }
}

for (const problem of problems.toSorted()) console.error(problem);
process.exit(problems.length ? 1 : 0);
