import { Database } from "bun:sqlite";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { applyMigrations } from "../test/platform.js";

export const MIGRATIONS = join(import.meta.dir, "../migrations");
export const SCHEMA_FILE = join(import.meta.dir, "../db/schema.ts");

const PRINT_WIDTH = 120;

interface Column {
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

interface ForeignKey {
  table: string;
  from: string;
  to: string;
}

interface Table {
  name: string;
  sql: string;
  columns: Column[];
  foreignKeys: ForeignKey[];
}

const pascal = (name: string) => name.replace(/(?:^|_)(\w)/g, (_, char: string) => char.toUpperCase());

const SQL_TYPES: Record<string, string> = { integer: "number", real: "number", text: "string", blob: "Uint8Array" };

/**
 * The values of every `check (col in ('a', 'b'))`, by column. A numeric check such as `in (0, 1)` is a
 * flag the code computes from a boolean, so it stays a number.
 */
function inChecks(sql: string): Map<string, string[]> {
  const checks = new Map<string, string[]>();
  for (const [, column, list] of sql.matchAll(/check\s*\(\s*"?(\w+)"?\s+in\s*\(([^)]*)\)\s*\)/gi)) {
    const values = [...list!.matchAll(/'([^']*)'/g)].map(([, value]) => value!);
    if (values.length > 0) checks.set(column!, values);
  }
  return checks;
}

function readTables(sqlite: Database): Table[] {
  const tables = sqlite
    .query<{ name: string; sql: string }, []>(
      `select name, sql from sqlite_master
       where type = 'table' and sql not like 'create virtual table%'
         and name not like 'sqlite\\_%' escape '\\' and name not like '\\_cf\\_%' escape '\\'
         and name not like 'news\\_fts\\_%' escape '\\'
       order by rowid`,
    )
    .all();

  return tables.map(({ name, sql }) => ({
    name,
    sql,
    columns: sqlite.query<Column, []>(`pragma table_info("${name}")`).all(),
    foreignKeys: sqlite.query<ForeignKey, []>(`pragma foreign_key_list("${name}")`).all(),
  }));
}

function union(name: string, values: string[]): string {
  const literals = values.map((value) => JSON.stringify(value));
  const line = `export type ${name} = ${literals.join(" | ")};`;
  if (line.length <= PRINT_WIDTH) return line;
  return `export type ${name} =\n${literals.map((literal) => `  | ${literal}`).join("\n")};`;
}

/**
 * The Kysely types of the migrated database. A `check (col in (...))` becomes a union type, and a
 * column that references a checked column takes its type. An autoincrement key or a column with a
 * default is `Generated`, so an insert may leave it out.
 */
export function renderSchema(sqlite: Database): string {
  const tables = readTables(sqlite);
  const unions: string[] = [];
  const unionOf = new Map<string, string>();

  for (const table of tables) {
    for (const [column, values] of inChecks(table.sql)) {
      const name = column === "code" ? `${pascal(table.name)}Code` : `${pascal(table.name)}${pascal(column)}`;
      unionOf.set(`${table.name}.${column}`, name);
      unions.push(union(name, values));
    }
  }

  const interfaces = tables.map((table) => {
    const autoincrement = /\bautoincrement\b/i.test(table.sql);
    const fields = table.columns.map((column) => {
      const reference = table.foreignKeys.find((key) => key.from === column.name);
      const base =
        unionOf.get(`${table.name}.${column.name}`) ??
        (reference && unionOf.get(`${reference.table}.${reference.to}`)) ??
        SQL_TYPES[column.type.toLowerCase()] ??
        "unknown";
      const nullable = column.notnull === 0 && column.pk === 0;
      const type = nullable ? `${base} | null` : base;
      const generated = (column.pk === 1 && autoincrement) || column.dflt_value !== null;
      return `  ${column.name}: ${generated ? `Generated<${type}>` : type};`;
    });
    return `export interface ${pascal(table.name)}Table {\n${fields.join("\n")}\n}`;
  });

  const database = tables.map((table) => `  ${table.name}: ${pascal(table.name)}Table;`);

  return [
    "// Written by `bun run schema` from the migrations.",
    'import type { Generated } from "kysely";',
    unions.join("\n"),
    ...interfaces,
    `export interface Database {\n${database.join("\n")}\n}`,
  ]
    .join("\n\n")
    .concat("\n");
}

if (import.meta.main) {
  const sqlite = new Database(":memory:");
  applyMigrations(sqlite, MIGRATIONS);
  const schema = renderSchema(sqlite);

  if (!process.argv.includes("--check")) {
    writeFileSync(SCHEMA_FILE, schema);
  } else if (readFileSync(SCHEMA_FILE, "utf8") !== schema) {
    console.error("apps/api/db/schema.ts does not match the migrations; run `bun run schema`.");
    process.exit(1);
  }
}
