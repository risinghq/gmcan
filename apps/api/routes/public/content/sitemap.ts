import { SitemapSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";

import { respond } from "../../../lib/respond.js";
import { listSitemapEntries } from "../../../services/sitemap.service.js";

const router = new Hono();

router.get("/", async (c) => respond(c, SitemapSchema, await listSitemapEntries()));

export default router;
