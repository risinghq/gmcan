import { PublicGroupTopicSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { notFound } from "../../../lib/errors/app-error.js";
import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { resolveAssetAccessUrl } from "../../../services/assets/service.js";
import { getResearchLineLocalized, listPublicResearchLines } from "../../../services/group.service.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });

router.get("/", async (c) =>
  respond(c, z.array(PublicGroupTopicSchema), await listPublicResearchLines(c.get("locale"))),
);

router.get("/:id", validate("param", IdParam), async (c) => {
  const row = await getResearchLineLocalized(c.req.valid("param").id, c.get("locale"));
  if (!row) throw notFound();
  return respond(c, PublicGroupTopicSchema, {
    ...row,
    asset: await resolveAssetAccessUrl({ ownerType: "research_line", ownerId: row.id, slot: "photo" }),
  });
});

export default router;
