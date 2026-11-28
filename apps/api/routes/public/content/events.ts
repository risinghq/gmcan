import { PublicEventSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { notFound } from "../../../lib/errors/app-error.js";
import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { getEventLocalized, listEventsLocalized } from "../../../services/event.service.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });

router.get("/", async (c) => respond(c, z.array(PublicEventSchema), await listEventsLocalized(c.get("locale"))));

router.get("/:id", validate("param", IdParam), async (c) => {
  const row = await getEventLocalized(c.req.valid("param").id, c.get("locale"));
  if (!row) throw notFound();
  return respond(c, PublicEventSchema, row);
});

export default router;
