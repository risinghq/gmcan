export type TableDef = { name: string; sql: string };

/** Orders tables so that each comes before every table it references. */
export function childrenFirst(tables: TableDef[]): string[] {
  return peel(tables, (cycle) => {
    throw new Error(`Foreign keys form a cycle among ${cycle}`);
  });
}

/**
 * Dropping a table deletes its rows, and SQLite resolves every foreign key on a dropped row's children,
 * so a child whose parent is gone fails with "no such table" even when the checks are deferred. Children
 * go first. Deferring the checks lets a cycle, which an earlier schema may hold, break at any table.
 * An FTS table's shadow tables share its name as a prefix and go when it does.
 */
export function dropAll(tables: TableDef[]): string {
  const virtual = tables.filter((table) => /^create virtual table/i.test(table.sql)).map((table) => table.name);
  const owned = tables.filter(
    (table) => !virtual.some((owner) => table.name === owner || table.name.startsWith(`${owner}_`)),
  );
  const order = peel(owned, (cycle) => cycle.slice(0, 1));
  const drops = [...virtual, ...order].map((name) => `DROP TABLE "${name}";`);
  return ["PRAGMA defer_foreign_keys = on;", ...drops].join("\n");
}

/** Takes tables no remaining table references, round by round. When none is free, onCycle picks the next. */
function peel(tables: TableDef[], onCycle: (cycle: string[]) => string[]): string[] {
  let remaining = tables.map((table) => ({ name: table.name, parents: referencedTables(table) }));
  const order: string[] = [];
  while (remaining.length > 0) {
    const free = remaining.filter((table) => !remaining.some((other) => other.parents.has(table.name)));
    const taken = free.length > 0 ? free.map((table) => table.name) : onCycle(remaining.map((table) => table.name));
    order.push(...taken);
    remaining = remaining.filter((table) => !taken.includes(table.name));
  }
  return order;
}

function referencedTables(table: TableDef): Set<string> {
  const parents = [...table.sql.matchAll(/references\s+["`]?(\w+)/gi)].map((match) => match[1] ?? "");
  return new Set(parents.filter((parent) => parent !== table.name));
}
