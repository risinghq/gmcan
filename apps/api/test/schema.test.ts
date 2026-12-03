import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { MIGRATIONS, SCHEMA_FILE, renderSchema } from "../scripts/schema.js";
import { applyMigrations } from "./platform.js";

test("db/schema.ts types the migrated database; `bun run schema` rewrites it", () => {
  const sqlite = new Database(":memory:");
  applyMigrations(sqlite, MIGRATIONS);

  expect(renderSchema(sqlite)).toBe(readFileSync(SCHEMA_FILE, "utf8"));
});
