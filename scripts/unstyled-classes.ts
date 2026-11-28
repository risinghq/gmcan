#!/usr/bin/env bun
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Fails when a component template names a class that no style reaching that component defines. Emulated
// encapsulation scopes a component's rules to its own template, so a class defined only in another
// component's stylesheet does nothing here. A class reaches a template from the component's own
// styles, styles.scss, a child's :host(.name) rule, or an ::ng-deep rule.
import { Glob } from "bun";

const web = new URL("../apps/web/", import.meta.url).pathname;
const src = `${web}src/`;
const sass = await import(Bun.resolveSync("sass", web));
const options = { loadPaths: [`${web}node_modules`], logger: sass.Logger.silent };

const RULE_SELECTOR = /([^{};]+)\{/g;
const SELECTOR_CLASS = /\.(-?[a-zA-Z_][\w-]*)/g;
const HOST_CLASS = /:host\(\.([\w-]+)\)/g;
const TEMPLATE = /\btemplate:\s*`([^`]*)`/;
const TEMPLATE_URL = /\btemplateUrl:\s*"([^"]+)"/;
const INLINE_STYLES = /\bstyles:\s*\[?\s*`([^`]*)`/;
const STYLE_URLS = /\bstyleUrls?:\s*(\[[^\]]*\]|"[^"]+")/;
const TEMPLATE_CLASSES = [/\sclass="([^"{]*)"/g, /\[class\.([\w-]+)\]/g];
// Classes that a library styles from its own sheets: Angular Material and CDK, ngx-editor and ngb-pagination.
const LIBRARY = /^(mat|mdc|cdk)-|^(ProseMirror|pagination|page-item|page-link)$/;

type Component = { file: string; template: string; css: string };

function selectorClasses(css: string): Set<string> {
  const classes = new Set<string>();
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(RULE_SELECTOR))
    for (const m of rule[1].matchAll(SELECTOR_CLASS)) classes.add(m[1]);
  return classes;
}

const compiled = new Map<string, string>();
function compileFile(path: string): string {
  if (!compiled.has(path)) compiled.set(path, sass.compile(path, options).css);
  return compiled.get(path)!;
}

async function component(file: string): Promise<Component | undefined> {
  const source = await Bun.file(src + file).text();
  if (!source.includes("@Component(")) return undefined;
  const dir = dirname(src + file);

  const templateUrl = source.match(TEMPLATE_URL)?.[1];
  const template = templateUrl ? await Bun.file(resolve(dir, templateUrl)).text() : (source.match(TEMPLATE)?.[1] ?? "");

  const sheets = [...(source.match(STYLE_URLS)?.[1].matchAll(/"([^"]+)"/g) ?? [])].map((m) =>
    compileFile(resolve(dir, m[1])),
  );
  const inline = source.match(INLINE_STYLES)?.[1];
  if (inline) sheets.push(sass.compileString(inline, { ...options, url: pathToFileURL(src + file) }).css);

  return { file, template, css: sheets.join("\n") };
}

function templateClasses(template: string): Set<string> {
  const names = new Set<string>();
  for (const pattern of TEMPLATE_CLASSES)
    for (const m of template.matchAll(pattern)) for (const name of m[1].split(/\s+/).filter(Boolean)) names.add(name);
  return names;
}

const components: Component[] = [];
for await (const file of new Glob("app/**/*.ts").scan(src)) {
  if (file.endsWith(".spec.ts")) continue;
  const found = await component(file);
  if (found) components.push(found);
}

const reachEverywhere = selectorClasses(compileFile(`${src}styles.scss`));
for (const { css } of components) {
  for (const m of css.matchAll(HOST_CLASS)) reachEverywhere.add(m[1]);
  for (const rule of css.matchAll(RULE_SELECTOR))
    if (rule[1].includes("::ng-deep")) for (const m of rule[1].matchAll(SELECTOR_CLASS)) reachEverywhere.add(m[1]);
}

let failures = 0;
for (const { file, template, css } of components) {
  const own = selectorClasses(css);
  for (const name of templateClasses(template)) {
    if (LIBRARY.test(name) || own.has(name) || reachEverywhere.has(name)) continue;
    console.error(`src/${file}: class "${name}" matches no style that reaches this component`);
    failures++;
  }
}
process.exit(failures ? 1 : 0);
