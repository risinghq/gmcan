import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import { sql } from "kysely";

import { db } from "../db/client.js";
import { childrenFirst, dropAll, type TableDef } from "../scripts/table-order.js";
import { applyMigrations } from "./platform.js";

describe("table order", () => {
  test("the migrated schema has no foreign key cycle, so a remote reset can drop and reload it", async () => {
    const { rows } = await sql<TableDef>`
      select name, sql from sqlite_master
      where type = 'table' and sql not like 'create virtual table%' and name not like '\\_cf\\_%' escape '\\'
        and name not like 'sqlite\\_%' escape '\\' and name not like 'news\\_fts\\_%' escape '\\'`.execute(db);

    const order = childrenFirst(rows);
    expect(order.indexOf("news")).toBeLessThan(order.indexOf("member"));
    expect(order).toHaveLength(rows.length);
  });

  test("a cycle is reported with the tables in it", () => {
    const tables = [
      { name: "a", sql: 'create table "a" ("b" integer references "b" ("id"))' },
      { name: "b", sql: 'create table "b" ("a" integer references "a" ("id"))' },
    ];
    expect(() => childrenFirst(tables)).toThrow("Foreign keys form a cycle among a,b");
  });

  test("the drop removes a schema whose filled tables reference each other in a cycle", () => {
    const sqlite = new Database(":memory:");
    sqlite.exec("PRAGMA foreign_keys = on");
    sqlite.exec(`
      create table a (id integer primary key, b integer references b (id));
      create table b (id integer primary key, a integer references a (id));
      create virtual table notes using fts5 (body);
      insert into a values (1, null);
      insert into b values (1, 1);
      update a set b = 1;
      insert into notes values ('kept until the drop');`);
    const tables = sqlite.query<TableDef, []>("select name, sql from sqlite_master where type = 'table'").all();

    // D1 runs a SQL file as one transaction.
    sqlite.transaction(() => sqlite.exec(dropAll(tables)))();

    expect(sqlite.query("select name from sqlite_master").all()).toEqual([]);
  });

  test("the drop removes the migrated schema while publications still reference their journals", () => {
    const sqlite = new Database(":memory:");
    sqlite.exec("PRAGMA foreign_keys = on");
    applyMigrations(sqlite, join(import.meta.dir, "../migrations"));
    sqlite.exec(`
      insert into journal (id, name) values (1, 'Revista');
      insert into publication (kindCode, journalId, issue, publishedAt, translations, createdAt, updatedAt)
      values ('journal_article', 1, 1, '2026-01-01', '{}', '2026-01-01', '2026-01-01');`);
    const tables = sqlite
      .query<TableDef, []>("select name, sql from sqlite_master where type = 'table' and name <> 'sqlite_sequence'")
      .all();

    sqlite.transaction(() => sqlite.exec(dropAll(tables)))();

    expect(sqlite.query("select name from sqlite_master where name <> 'sqlite_sequence'").all()).toEqual([]);
  });
});
