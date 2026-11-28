import { ContentVersionSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";

import { respond } from "../../../lib/respond.js";
import { readContentVersion } from "../../../services/content-version.service.js";

const router = new Hono();

router.get("/", async (c) => {
  c.header("Cache-Control", "no-store");
  return respond(c, ContentVersionSchema, { version: await readContentVersion() });
});

export default router;
