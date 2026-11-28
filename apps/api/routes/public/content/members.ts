import { PublicMemberProfileSchema, PublicMemberSchema, SlugParamSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { notFound } from "../../../lib/errors/app-error.js";
import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { getMemberProfileLocalized, listMembersLocalized } from "../../../services/member/queries.js";

const router = new Hono();

router.get("/", async (c) => {
  return respond(c, z.array(PublicMemberSchema), await listMembersLocalized(c.get("locale")));
});

router.get("/:slug", validate("param", SlugParamSchema), async (c) => {
  const profile = await getMemberProfileLocalized(c.req.valid("param").slug, c.get("locale"));
  if (!profile) throw notFound();
  return respond(c, PublicMemberProfileSchema, profile);
});

export default router;
