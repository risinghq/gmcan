import type { EmailSettings, EmailSettingsWrite } from "@gmcan/contracts/admin";

import { db } from "../db/client.js";

/** The table has no row until an administrator saves the settings. */
export async function readEmailSettings(): Promise<EmailSettings> {
  const row = await db
    .selectFrom("email_settings")
    .select("applicationRecipient")
    .where("id", "=", 1)
    .executeTakeFirst();
  return row ?? { applicationRecipient: null };
}

export async function saveEmailSettings(settings: EmailSettingsWrite): Promise<void> {
  await db
    .insertInto("email_settings")
    .values({ id: 1, ...settings })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(settings))
    .execute();
}
