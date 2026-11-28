import { describe, expect, test } from "bun:test";

import { sql } from "kysely";

import { db } from "../db/client.js";
import { childrenFirst, type TableDef } from "../scripts/table-order.js";

describe("table order", () => {
  test("the migrated schema has no foreign key cycle, so a remote reset can drop and reload it", async () => {
    const { rows } = await sql<TableDef>`
      select name, sql from sqlite_master
      where type = 'table' and sql not like 'create virtual table%' and name not like '\\_cf\\_%' escape '\\'
        and name not like 'sqlite\\_%' escape '\\' and name not like 'news\\_fts\\_%' escape '\\'`.execute(db);

    const order = childrenFirst(rows);
    expect(order.indexOf("member")).toBeLessThan(order.indexOf("role"));
    expect(order).toHaveLength(rows.length);
  });

  test("a cycle is reported with the tables in it", () => {
    const tables = [
      { name: "a", sql: 'create table "a" ("b" integer references "b" ("id"))' },
      { name: "b", sql: 'create table "b" ("a" integer references "a" ("id"))' },
    ];
    expect(() => childrenFirst(tables)).toThrow("Foreign keys form a cycle among a,b");
  });
});
