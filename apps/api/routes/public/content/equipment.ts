import { PublicEquipmentSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { respond } from "../../../lib/respond.js";
import { listEquipment } from "../../../services/group/queries.js";

const router = new Hono();

router.get("/", async (c) => respond(c, z.array(PublicEquipmentSchema), await listEquipment()));

export default router;
