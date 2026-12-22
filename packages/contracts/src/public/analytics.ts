import * as z from "zod";

import { ANALYTICS_ID } from "../analytics.js";

/** The identifiers are public: each one appears in the page that loads its script. */
export const AnalyticsSettingsSchema = z.object({
  cloudflare: z.string().regex(ANALYTICS_ID.cloudflare).nullable(),
  google: z.string().regex(ANALYTICS_ID.google).nullable(),
  clarity: z.string().regex(ANALYTICS_ID.clarity).nullable(),
});
