export type TableDef = { name: string; sql: string };

/** Orders tables so that each comes before every table it references. */
export function childrenFirst(tables: TableDef[]): string[] {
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

/**
 * D1 checks foreign keys on every DROP TABLE. Deferring them to the end of the file lets the tables go in any
 * order, so the drop works on any earlier schema, even one whose foreign keys form a cycle.
 * An FTS table's shadow tables share its name as a prefix and go when it does.
 */
export function dropAll(tables: TableDef[]): string {
  const virtual = tables.filter((table) => /^create virtual table/i.test(table.sql)).map((table) => table.name);
  const owned = tables
    .map((table) => table.name)
    .filter((name) => !virtual.some((owner) => name === owner || name.startsWith(`${owner}_`)));
  const drops = [...virtual, ...owned].map((name) => `DROP TABLE "${name}";`);
  return ["PRAGMA defer_foreign_keys = on;", ...drops].join("\n");
}

function referencedTables(table: TableDef): Set<string> {
  const parents = [...table.sql.matchAll(/references\s+["`]?(\w+)/gi)].map((match) => match[1] ?? "");
  return new Set(parents.filter((parent) => parent !== table.name));
}
