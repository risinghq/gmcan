import { db } from "../db/client.js";
import { freeSlug, slugify } from "../lib/slug.js";

/** A slug for a new row of the table, made from the text and unused by any row. */
export async function newSlug(table: "news" | "member", text: string): Promise<string> {
  const base = slugify(text);
  const rows = await db
    .selectFrom(table)
    .select("slug")
    .where((eb) => eb.or([eb("slug", "=", base), eb("slug", "like", `${base}-%`)]))
    .execute();
  return freeSlug(base, new Set(rows.map((row) => row.slug)));
}
