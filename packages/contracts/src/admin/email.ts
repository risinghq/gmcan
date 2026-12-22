import * as z from "zod";

/** Null until an administrator saves an address. */
export const EmailSettingsSchema = z.object({ applicationRecipient: z.string().nullable() });
export const EmailSettingsWriteSchema = z.object({ applicationRecipient: z.email() });

export type EmailSettings = z.infer<typeof EmailSettingsSchema>;
export type EmailSettingsWrite = z.infer<typeof EmailSettingsWriteSchema>;
