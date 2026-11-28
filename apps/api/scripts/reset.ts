// Replaces a database and its bucket with the sample data. Without flags it rebuilds the local D1 and
// R2 emulation under .wrangler/state. With --remote it seeds a scratch copy, then replaces the deployed
// D1 database with that copy and uploads its files to the deployed R2 bucket.
import { Database } from "bun:sqlite";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { unstable_readConfig } from "wrangler";

// Tables whose rows are derived: wrangler's migration bookkeeping, the FTS index, which triggers fill,
// and the content version, which the migration sets to a new value on every reset.
const DERIVED_TABLES = /^(d1_migrations|_cf_.*|sqlite_.*|news_fts(_.*)?|site_state)$/;
// D1 owns these. Every other table is the app's and a remote reset drops it.
const SYSTEM_TABLES = /^(_cf_|sqlite_)/;

const apiDir = resolve(import.meta.dir, "..");
const remote = process.argv.includes("--remote");

const password = process.env.SEED_PASSWORD ?? "";
if (password.length < 8) {
  console.error("Set SEED_PASSWORD, at least 8 characters, in the root .env. Copy .env.example to start.");
  process.exit(1);
}

const stateDir = remote ? mkdtempSync(join(tmpdir(), "gmcan-seed-")) : join(apiDir, ".wrangler/state");
if (!remote) rmSync(stateDir, { recursive: true, force: true });
process.env.GMCAN_STATE_DIR = stateDir;
// wrangler.jsonc declares production. The seed runs against local emulation and never signs anything.
process.env.NODE_ENV = "development";
process.env.ASSET_SIGNING_SECRET ??= "seed-only";

function run(args: string[], stdout: "inherit" | "pipe"): string {
  const result = Bun.spawnSync(["bunx", "wrangler", ...args], { cwd: apiDir, stdout, stderr: "inherit" });
  if (result.exitCode !== 0) {
    if (result.stdout) process.stdout.write(result.stdout);
    throw new Error(`wrangler ${args.slice(0, 3).join(" ")} failed`);
  }
  return result.stdout?.toString() ?? "";
}

function wrangler(...args: string[]) {
  run(args, "inherit");
}

function remoteQuery<Row>(sql: string): Row[] {
  const output = run(["d1", "execute", "gmcan", "--remote", "--json", "--command", sql], "pipe");
  const [statement] = JSON.parse(output) as Array<{ results: Row[] }>;
  return statement?.results ?? [];
}

wrangler("d1", "migrations", "apply", "gmcan", "--local", "--persist-to", stateDir);
const platform = await import("./cloudflare-bun.js");
try {
  const { seed } = await import("../db/seed.js");
  await seed(password);
  if (remote) await replaceRemote();
  await printAccounts(await frontendUrl());
} finally {
  await platform.dispose();
}
process.exit(0);

async function frontendUrl(): Promise<string> {
  if (remote) return String(unstable_readConfig({ config: join(apiDir, "wrangler.jsonc") }).vars.FRONTEND_URL);
  const { env } = await import("cloudflare:workers");
  return String(env.FRONTEND_URL);
}

async function printAccounts(url: string) {
  const { seedData } = await import("../db/seed/data.js");
  const active = seedData.members.filter((member) => member.isActive);
  const shown = ["administrator", "researcher", "visitor"].flatMap((role) => {
    const member = active.find((candidate) => candidate.roleCode === role);
    return member ? [member] : [];
  });

  console.log(`\nSign in at ${url}/login with the password ${password}:`);
  for (const member of shown) console.log(`  ${member.roleCode.padEnd(16)}${member.email}`);
  const others = seedData.members.length - shown.length;
  console.log(`${others} more sample members share it. db/seed/data/members.json lists them.`);
}

async function replaceRemote() {
  const tables = remoteQuery<{ name: string; sql: string }>(
    "select name, sql from sqlite_master where type = 'table'",
  ).filter((table) => !SYSTEM_TABLES.test(table.name));
  const oldKeys = tables.some((table) => table.name === "asset")
    ? remoteQuery<{ storageKey: string }>("select storageKey from asset").map((row) => row.storageKey)
    : [];

  if (tables.length > 0) runRemoteSql("drop.sql", dropTables(tables));
  wrangler("d1", "migrations", "apply", "gmcan", "--remote");
  runRemoteSql("seed.sql", dumpData());

  const newKeys = await uploadObjects();
  for (const key of oldKeys.filter((old) => !newKeys.has(old))) {
    wrangler("r2", "object", "delete", `gmcan-assets/${key}`, "--remote");
  }
}

function runRemoteSql(name: string, sql: string) {
  const file = join(stateDir, name);
  writeFileSync(file, sql);
  wrangler("d1", "execute", "gmcan", "--remote", "--yes", "--file", file);
}

/**
 * D1 checks foreign keys on every DROP TABLE, so a table goes only once no remaining table references it.
 * An FTS table's shadow tables share its name as a prefix and go when it does.
 */
function dropTables(tables: Array<{ name: string; sql: string }>): string {
  const virtual = tables.filter((table) => /^create virtual table/i.test(table.sql)).map((table) => table.name);
  const owned = tables.filter(
    (table) => !virtual.some((owner) => table.name === owner || table.name.startsWith(`${owner}_`)),
  );
  return [...virtual, ...childrenFirst(owned)].map((name) => `DROP TABLE "${name}";`).join("\n");
}

/** Orders tables so that each comes before every table it references. */
function childrenFirst(tables: Array<{ name: string; sql: string }>): string[] {
  let remaining = tables.map((table) => ({ name: table.name, parents: referencedTables(table) }));
  const order: string[] = [];
  while (remaining.length > 0) {
    const leaves = remaining.filter((table) => !remaining.some((other) => other.parents.has(table.name)));
    if (leaves.length === 0) throw new Error(`Foreign keys form a cycle among ${remaining.map((t) => t.name)}`);
    order.push(...leaves.map((table) => table.name));
    remaining = remaining.filter((table) => !leaves.includes(table));
  }
  return order;
}

function referencedTables(table: { name: string; sql: string }): Set<string> {
  const parents = [...table.sql.matchAll(/references\s+["`]?(\w+)/gi)].map((match) => match[1] ?? "");
  return new Set(parents.filter((parent) => parent !== table.name));
}

function dumpData(): string {
  const dbDir = join(stateDir, "v3/d1/miniflare-D1DatabaseObject");
  const files = readdirSync(dbDir).filter((name) => name.endsWith(".sqlite") && name !== "metadata.sqlite");
  const [file] = files;
  if (!file || files.length > 1) throw new Error(`Expected one local D1 database under ${dbDir}, found ${files}`);
  const sqlite = new Database(join(dbDir, file), { readonly: true });
  // D1 refuses a seed file whose child rows precede their parents, even with deferred foreign keys.
  const tables = childrenFirst(
    sqlite
      .query<{ name: string; sql: string }, []>("select name, sql from sqlite_master where type = 'table'")
      .all()
      .filter((table) => !DERIVED_TABLES.test(table.name)),
  ).toReversed();

  const statements = ["PRAGMA defer_foreign_keys = on;"];
  for (const table of tables) {
    const columns = sqlite.query<{ name: string }, []>(`select name from pragma_table_info('${table}')`).all();
    const names = columns.map((column) => `"${column.name}"`);
    const quoted = names.map((name) => `quote(${name})`).join(" || ',' || ");
    const rows = sqlite.query<{ values: string }, []>(`select ${quoted} as "values" from "${table}"`).all();
    for (const row of rows) statements.push(`INSERT INTO "${table}" (${names.join(",")}) VALUES (${row.values});`);
  }
  sqlite.close();
  return statements.join("\n");
}

async function uploadObjects(): Promise<Set<string>> {
  const { env } = await import("cloudflare:workers");
  const keys = (await env.STORAGE.list()).objects.map((object) => object.key);
  const objectFile = join(stateDir, "object");
  /* oxlint-disable no-await-in-loop -- uploads reuse one temp file, so process them serially */
  for (const key of keys) {
    const object = await env.STORAGE.get(key);
    if (!object) continue;
    writeFileSync(objectFile, new Uint8Array(await object.arrayBuffer()));
    const contentType = object.httpMetadata?.contentType ?? "application/octet-stream";
    wrangler(
      "r2",
      "object",
      "put",
      `gmcan-assets/${key}`,
      "--remote",
      "--file",
      objectFile,
      "--content-type",
      contentType,
    );
  }
  /* oxlint-enable no-await-in-loop */
  return new Set(keys);
}
