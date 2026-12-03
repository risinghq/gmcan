#!/usr/bin/env bun
// A route writes JSON through respond(), which parses the body with its contract; c.json skips that.
import { Glob } from "bun";

const api = new URL("../apps/api/", import.meta.url).pathname;

const bare: string[] = [];
for await (const path of new Glob("routes/**/*.ts").scan(api)) {
  if (/\bc\.json\(/.test(await Bun.file(api + path).text())) bare.push(`apps/api/${path}`);
}

if (bare.length > 0) {
  console.error(`Routes that write JSON without respond():\n  ${bare.join("\n  ")}`);
  process.exit(1);
}
