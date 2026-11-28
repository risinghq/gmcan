import { writeFileSync } from "node:fs";
import { join } from "node:path";

import * as tables from "../src/api/index.js";
import { routesOf } from "../src/endpoint.js";

const header = `// Written by \`bun run routes\` from the endpoint tables in ./api.
import type * as Tables from "./api/index.js";
import type { Routes } from "./endpoint.js";
`;

const exports = Object.entries(tables).map(
  ([name, table]) => `export const ${name}: Routes<typeof Tables.${name}> = ${JSON.stringify(routesOf(table))};`,
);

writeFileSync(join(import.meta.dir, "../src/routes.ts"), [header, ...exports].join("\n\n") + "\n");
