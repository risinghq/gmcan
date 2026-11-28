import { LookupDataSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";

import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "../../../lib/locales.js";
import { respond } from "../../../lib/respond.js";
import { getLookupData } from "../../../services/ref.service.js";

const router = new Hono();

router.get("/", async (c) => {
  const data = await getLookupData(c.get("locale"));
  return respond(c, LookupDataSchema, {
    ...data,
    locales: { supported: [...SUPPORTED_LOCALES], default: DEFAULT_LOCALE },
  });
});

export default router;
