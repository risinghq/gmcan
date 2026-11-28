import { PublicHomeSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";

import { respond } from "../../../lib/respond.js";
import { getHome } from "../../../services/home.service.js";

const router = new Hono();

router.get("/", async (c) => respond(c, PublicHomeSchema, await getHome(c.get("locale"))));

export default router;
