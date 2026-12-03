#!/usr/bin/env bun
// Fails when a routed component's file or class breaks the page and layout naming
// (docs/architecture.md, Web), or when two components share a selector.
import { basename, dirname, resolve } from "node:path";

import { Glob } from "bun";

const app = new URL("../apps/web/src/app/", import.meta.url).pathname;
const LOADED = /loadComponent:\s*\(\)\s*=>\s*import\(\s*"([^"]+)"\s*\)/g;
const DEFAULT_CLASS = /export default class (\w+)/;
const SELECTOR = /\bselector:\s*"([^"]+)"/;
const KINDS = { page: "Page", layout: "Layout" } as const;

function resolveImport(file: string, specifier: string): string {
  const path = specifier.startsWith("@app/") ? app + specifier.slice(5) : resolve(dirname(file), specifier);
  return `${path}.ts`;
}

async function routedProblem(routes: string, specifier: string): Promise<string | undefined> {
  const target = resolveImport(app + routes, specifier);
  const kind = basename(target, ".ts").split(".").at(-1);
  if (kind !== "page" && kind !== "layout") {
    return `${routes}: ${specifier} is routed; name it <name>.page.ts or <name>.layout.ts`;
  }

  const name = (await Bun.file(target).text()).match(DEFAULT_CLASS)?.[1];
  if (!name?.endsWith(KINDS[kind])) return `${specifier}: its default class must end in ${KINDS[kind]}`;
}

async function routedProblems(routes: string): Promise<string[]> {
  const text = await Bun.file(app + routes).text();
  const problems = await Promise.all([...text.matchAll(LOADED)].map((m) => routedProblem(routes, m[1])));
  return problems.filter((problem) => problem !== undefined);
}

const problems: string[] = [];
const owners = new Map<string, string>();
for await (const file of new Glob("**/*.ts").scan(app)) {
  if (file.endsWith(".spec.ts")) continue;
  if (file.endsWith(".routes.ts")) problems.push(...(await routedProblems(file)));
  const selector = (await Bun.file(app + file).text()).match(SELECTOR)?.[1];
  if (!selector) continue;
  const owner = owners.get(selector);
  if (owner) problems.push(`${file}: selector ${selector} is already used by ${owner}`);
  else owners.set(selector, file);
}

for (const problem of problems.toSorted()) console.error(problem);
process.exit(problems.length ? 1 : 0);
