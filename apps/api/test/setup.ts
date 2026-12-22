import { Database } from "bun:sqlite";
import { join } from "node:path";

import { plugin } from "bun";

import newsKinds from "../db/seed/data/news-kinds.json" with { type: "json" };
import { applyMigrations, memoryBucket, sqliteD1 } from "./platform.js";

// One in-memory database and bucket per test file: `bun test --parallel` runs each file in a fresh global, which reruns this preload.
const sqlite = new Database(":memory:");
applyMigrations(sqlite, join(import.meta.dir, "../migrations"));
// Every news item needs a category, so each test file starts with the sample ones.
for (const { id, name } of newsKinds) {
  const translations = { es: { name: name.es }, en: { name: name.en } };
  sqlite.run("INSERT INTO news_kind (id, translations) VALUES (?, ?)", [id, JSON.stringify(translations)]);
}

const env = {
  DB: sqliteD1(sqlite),
  STORAGE: memoryBucket(),
  NODE_ENV: "test",
  PASSWORD_RESET_FROM: "resets@example.test",
};

let testFile: string | undefined;

plugin({
  name: "cloudflare-workers",
  setup(build) {
    build.module("cloudflare:workers", () => ({ exports: { env }, loader: "object" }));

    // A plain `bun test` loads every file into this one global and database, so state leaks between files.
    build.onLoad({ filter: /\.test\.ts$/ }, async ({ path }) => {
      if (testFile && testFile !== path) {
        throw new Error(
          "test files share one database: run `bun run test`, which gives each file its own (--parallel)",
        );
      }
      testFile = path;
      return { contents: await Bun.file(path).text(), loader: "ts" };
    });
  },
});

(await import("./query-counter.js")).installQueryCounter();
