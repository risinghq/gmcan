import { PublicMemberProfileSchema, PublicMemberSchema, SlugParamSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { notFound } from "../../../lib/errors/app-error.js";
import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import {
  memberFullName,
  resolveMemberPhotoView,
  resolveMemberPhotoViews,
} from "../../../services/member-photo.service.js";
import { getMemberProfileLocalized, listMembersLocalized } from "../../../services/member.service.js";

const router = new Hono();

router.get("/", async (c) => {
  const locale = c.get("locale");
  const rows = await listMembersLocalized(locale);
  const photos = await resolveMemberPhotoViews(
    rows.map((row) => ({ memberId: row.id, fullName: memberFullName(row) })),
    locale,
  );
  return respond(
    c,
    z.array(PublicMemberSchema),
    rows.map((row) => Object.assign(row, photos.get(row.id)!)),
  );
});

router.get("/:slug", validate("param", SlugParamSchema), async (c) => {
  const locale = c.get("locale");
  const profile = await getMemberProfileLocalized(c.req.valid("param").slug, locale);
  if (!profile.member) throw notFound();

  const photo = await resolveMemberPhotoView({
    memberId: profile.member.id,
    fullName: memberFullName(profile.member),
    locale,
  });
  return respond(c, PublicMemberProfileSchema, { ...profile, member: { ...profile.member, ...photo } });
});

export default router;
