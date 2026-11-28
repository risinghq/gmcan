import { Hono } from "hono";

import { readContentVersion } from "../../../services/content-version.service.js";

const router = new Hono();

router.get("/", async (c) => {
  c.header("Cache-Control", "no-store");
  return c.json({ version: await readContentVersion() });
});

export default router;
