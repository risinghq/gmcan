import {
  AccountSchema,
  AdminMemberSchema,
  MemberProfileFieldsSchema,
  MemberPublishabilitySchema,
  MemberTranslationSchema,
} from "@gmcan/contracts/admin";
import { PasswordSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { z } from "zod";

import { translationsSchema } from "../../lib/admin-translations.js";
import { badRequest, notFound } from "../../lib/errors/app-error.js";
import { ok, respond } from "../../lib/respond.js";
import { extractFirstFile } from "../../lib/upload.js";
import { validate } from "../../lib/validate.js";
import { requirePermission } from "../../middleware/authz.js";
import { getAccountView } from "../../services/account.service.js";
import { putAsset } from "../../services/assets/service.js";
import { updateMemberProfile, updatePassword } from "../../services/member/commands.js";
import { getAdminMember, getMemberPublishability } from "../../services/member/queries.js";

const router = new Hono();
const ProfileBody = MemberProfileFieldsSchema.extend({
  translations: translationsSchema(MemberTranslationSchema.shape),
});

router.get("/me", requirePermission("account.self.read"), async (c) => {
  const view = await getAccountView(c.get("memberId"));
  if (!view) throw notFound();
  return respond(c, AccountSchema, view);
});

router.get("/profile", requirePermission("account.self.read"), async (c) => {
  const member = await getAdminMember(c.get("memberId"));
  if (!member) throw notFound();
  return respond(c, AdminMemberSchema, member);
});

router.get("/profile/publishability", requirePermission("account.self.read"), async (c) => {
  return respond(c, MemberPublishabilitySchema, await getMemberPublishability(c.get("memberId")));
});

router.put("/profile", requirePermission("account.self.write"), validate("json", ProfileBody), async (c) => {
  await updateMemberProfile(c.get("memberId"), c.req.valid("json"));
  return ok(c);
});

router.put("/profile/photo", requirePermission("account.self.write"), async (c) => {
  const file = extractFirstFile(await c.req.parseBody({ all: true }));
  if (!file) throw badRequest("No file uploaded");

  const memberId = c.get("memberId");
  await putAsset({ ownerType: "member", ownerId: memberId, slot: "photo", file, actorId: memberId });
  return ok(c);
});

router.put(
  "/password",
  requirePermission("account.self.write"),
  validate("json", z.object({ password: PasswordSchema })),
  async (c) => {
    const { password } = c.req.valid("json");
    await updatePassword(c.get("memberId"), password, getCookie(c, "sid"));
    return ok(c);
  },
);

export default router;
