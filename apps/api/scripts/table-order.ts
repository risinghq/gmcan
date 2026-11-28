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

function referencedTables(table: TableDef): Set<string> {
  const parents = [...table.sql.matchAll(/references\s+["`]?(\w+)/gi)].map((match) => match[1] ?? "");
  return new Set(parents.filter((parent) => parent !== table.name));
}
