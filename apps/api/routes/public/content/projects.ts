import { ProjectStatusCodeSchema, PublicProjectSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { listProjectsLocalized } from "../../../services/project.service.js";

const router = new Hono();
const FilterQuery = z.object({ statusCode: ProjectStatusCodeSchema.optional() });

router.get("/", validate("query", FilterQuery), async (c) => {
  const projects = await listProjectsLocalized(c.get("locale"), c.req.valid("query").statusCode);
  return respond(c, z.array(PublicProjectSchema), projects);
});

export default router;
