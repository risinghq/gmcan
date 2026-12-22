#!/usr/bin/env bun
// Fails when the global stylesheet defines a class that no template or component of either frontend
// names, so a rule that lost its last user is deleted instead of lingering and colliding with a new one.
import { Glob } from "bun";

const apps = new URL("../apps/", import.meta.url).pathname;
const web = `${apps}web/`;
const sass = await import(Bun.resolveSync("sass", web));
const RULE_SELECTOR = /([^{};]+)\{/g;
const SELECTOR_CLASS = /\.(-?[a-zA-Z_][\w-]*)/g;
// A quoted string made only of class-like words: a class attribute, a routerLinkActive or panelClass value.
const CLASS_LIST = /["'`]\s*([\w-]+(?:\s+[\w-]+)*)\s*["'`]/g;
const CLASS_BINDING = /\bclass\.([\w-]+)/g;
// Astro's `class:list={{ name }}` and `class:list={{ name: condition }}`.
const CLASS_LIST_OBJECT = /class:list=\{[^}]*?\{\s*([\w-]+)\s*[:}]/g;
// Classes that a library renders into the DOM: Angular Material and CDK, ngx-editor and ngb-pagination.
const LIBRARY = /^(mat|mdc|cdk)-|^(ProseMirror|pagination|page-item|page-link)$/;

function globalClasses(): Set<string> {
  const options = { loadPaths: [`${web}node_modules`], logger: sass.Logger.silent };
  const { css } = sass.compile(`${web}src/styles.scss`, options);
  const classes = new Set<string>();
  for (const rule of css.matchAll(RULE_SELECTOR))
    for (const m of rule[1].matchAll(SELECTOR_CLASS)) if (!LIBRARY.test(m[1])) classes.add(m[1]);
  return classes;
}

async function namedClasses(): Promise<Set<string>> {
  const names = new Set<string>();
  for await (const file of new Glob("{web,site}/src/**/*.{html,ts,astro}").scan(apps)) {
    if (/\.(spec|test)\.ts$/.test(file)) continue;
    const text = await Bun.file(apps + file).text();
    for (const m of text.matchAll(CLASS_LIST)) for (const name of m[1].split(/\s+/)) names.add(name);
    for (const pattern of [CLASS_BINDING, CLASS_LIST_OBJECT]) for (const m of text.matchAll(pattern)) names.add(m[1]);
  }
  return names;
}

const defined = globalClasses();
const named = await namedClasses();
const unused = [...defined].filter((name) => !named.has(name)).toSorted();
for (const name of unused) console.error(`global styles: class "${name}" is used by no template`);
process.exit(unused.length ? 1 : 0);
