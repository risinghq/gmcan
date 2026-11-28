#!/usr/bin/env bun
// Fails when the global stylesheet defines a class that no template or component names, so a rule
// that lost its last user is deleted instead of lingering and colliding with a new one.
import { Glob } from "bun";

const web = new URL("../apps/web/src/", import.meta.url).pathname;
const SELECTOR_LINE = /^(?!@(?:use|include|import|forward))[^;]*[{,]$/;
const SELECTOR_CLASS = /\.(-?[a-zA-Z_][\w-]*)/g;
// A quoted string made only of class-like words: a class attribute, a routerLinkActive or panelClass value.
const CLASS_LIST = /["'`]\s*([\w-]+(?:\s+[\w-]+)*)\s*["'`]/g;
const CLASS_BINDING = /\bclass\.([\w-]+)/g;
// Classes that a library renders into the DOM: Angular Material and CDK, ngx-editor and ngb-pagination.
const LIBRARY = /^(mat|mdc|cdk)-|^(ProseMirror|pagination|page-item|page-link)$/;

function globalClasses(sheet: string): Set<string> {
  const classes = new Set<string>();
  const source = sheet.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const line of source.split("\n")) {
    if (!SELECTOR_LINE.test(line.trim())) continue;
    for (const m of line.matchAll(SELECTOR_CLASS)) if (!LIBRARY.test(m[1])) classes.add(m[1]);
  }
  return classes;
}

async function namedClasses(): Promise<Set<string>> {
  const names = new Set<string>();
  for await (const file of new Glob("app/**/*.{html,ts}").scan(web)) {
    if (file.endsWith(".spec.ts")) continue;
    const text = await Bun.file(web + file).text();
    for (const m of text.matchAll(CLASS_LIST)) for (const name of m[1].split(/\s+/)) names.add(name);
    for (const m of text.matchAll(CLASS_BINDING)) names.add(m[1]);
  }
  return names;
}

const defined = globalClasses(await Bun.file(`${web}styles.scss`).text());
const named = await namedClasses();
const unused = [...defined].filter((name) => !named.has(name)).toSorted();
for (const name of unused) console.error(`styles.scss: class "${name}" is used by no template`);
process.exit(unused.length ? 1 : 0);
