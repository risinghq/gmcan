import { PublicSoftwareSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { respond } from "../../../lib/respond.js";
import { listSoftwareLocalized } from "../../../services/group.service.js";

const router = new Hono();

router.get("/", async (c) => respond(c, z.array(PublicSoftwareSchema), await listSoftwareLocalized(c.get("locale"))));

export default router;
