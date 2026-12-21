import type { AnalyticsSettings } from "@gmcan/contracts/analytics";

import { db } from "../db/client.js";

const OFF: AnalyticsSettings = { cloudflare: null, google: null, clarity: null };

/** The table has no row until an administrator saves the settings. */
export async function readAnalytics(): Promise<AnalyticsSettings> {
  const row = await db
    .selectFrom("analytics")
    .select(["cloudflare", "google", "clarity"])
    .where("id", "=", 1)
    .executeTakeFirst();
  return row ?? OFF;
}

export async function saveAnalytics(settings: AnalyticsSettings): Promise<void> {
  await db
    .insertInto("analytics")
    .values({ id: 1, ...settings })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(settings))
    .execute();
}
