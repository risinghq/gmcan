import { SlugParamSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";

import { notFound } from "../../../lib/errors/app-error.js";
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
  return c.json(rows.map((row) => Object.assign({}, row, photos.get(row.id))));
});

router.get("/:slug", validate("param", SlugParamSchema), async (c) => {
  const locale = c.get("locale");
  const { slug } = c.req.valid("param");
  const profile = await getMemberProfileLocalized(slug, locale);
  if (!profile.member) throw notFound();

  const member = {
    ...profile.member,
    ...(await resolveMemberPhotoView({
      memberId: profile.member.id,
      fullName: memberFullName(profile.member),
      locale,
    })),
  };

  return c.json({ ...profile, member });
});

export default router;
