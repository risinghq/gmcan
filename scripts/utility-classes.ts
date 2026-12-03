#!/usr/bin/env bun
// Fails when a template or stylesheet names a spacing, sizing, alignment or colour utility class.
// A component styles its own layout in its stylesheet under a name that says what the element is.
import { Glob } from "bun";

const src = new URL("../apps/web/src/", import.meta.url).pathname;
const UTILITY = [
  /^[mp][trblxy]?-\d+$/,
  /^(full|mid|half)-width$/,
  /^(width|height|w|h)-\d+$/,
  /^(text|bg)-(red|green|blue|grey|gray|white|black|center|left|right)$/,
  /^(red|green|blue|grey|gray|white|black)-(text|bg)$/,
  /^(center|middle|left|right|auto|pad|flex-news)$/,
];
const TEMPLATE_CLASSES = [/\sclass="([^"{]*)"/g, /\[class\.([\w-]+)\]/g];
const SELECTOR = /([^{};]+)\{/g;
const SELECTOR_CLASS = /\.(-?[a-zA-Z_][\w-]*)/g;

function usedNames(file: string, text: string): string[] {
  if (file.endsWith(".scss")) {
    const css = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    return [...css.matchAll(SELECTOR)].flatMap((rule) => [...rule[1].matchAll(SELECTOR_CLASS)].map((m) => m[1]));
  }
  return TEMPLATE_CLASSES.flatMap((pattern) => [...text.matchAll(pattern)].flatMap((m) => m[1].split(/\s+/)));
}

let failures = 0;
for await (const file of new Glob("**/*.{html,ts,scss}").scan(src)) {
  if (file.endsWith(".spec.ts")) continue;
  const names = new Set(usedNames(file, await Bun.file(src + file).text()));
  for (const name of names) {
    if (!UTILITY.some((pattern) => pattern.test(name))) continue;
    console.error(`src/${file}: "${name}" is a utility class; name the element and style it in its component`);
    failures++;
  }
}
process.exit(failures ? 1 : 0);
