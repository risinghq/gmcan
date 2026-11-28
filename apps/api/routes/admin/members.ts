import {
  AdminMemberListItemSchema,
  AdminMemberSchema,
  AuthorCandidateSchema,
  EmailExistsSchema,
  MemberAdminFieldsSchema,
  MemberCreateFieldsSchema,
  MemberPublishabilitySchema,
  MemberTranslationSchema,
} from "@gmcan/contracts/admin";
import { MemberTypeCodeSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { translationsSchema } from "../../lib/admin-translations.js";
import { notFound } from "../../lib/errors/app-error.js";
import { created, ok, respond } from "../../lib/respond.js";
import { validate } from "../../lib/validate.js";
import { requirePermission } from "../../middleware/authz.js";
import { createMember, deleteMember, updateMember } from "../../services/member/commands.js";
import {
  getAdminMember,
  getMemberPublishability,
  listAdminMembers,
  memberExists,
  searchAuthorPool,
  verifyEmailExists,
} from "../../services/member/queries.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });
const translations = translationsSchema(MemberTranslationSchema.shape);
const MemberBody = MemberAdminFieldsSchema.extend({ translations });
const MemberCreateBody = MemberCreateFieldsSchema.extend({ translations });

const FilterQuery = z.object({
  q: z.string().optional(),
  isActive: z.coerce
    .number()
    .pipe(z.union([z.literal(0), z.literal(1)]))
    .optional(),
  memberTypeCode: MemberTypeCodeSchema.optional(),
});

router.get("/", requirePermission("members.read"), validate("query", FilterQuery), async (c) => {
  const locale = c.get("locale");
  const { q, isActive, memberTypeCode } = c.req.valid("query");
  return respond(
    c,
    z.array(AdminMemberListItemSchema),
    await listAdminMembers(locale, { q, isActive, memberTypeCode }),
  );
});

router.get(
  "/exists/email",
  requirePermission("members.read"),
  validate("query", z.object({ email: z.string().min(1) })),
  async (c) => {
    const { email } = c.req.valid("query");
    const found = await verifyEmailExists(email);
    return respond(c, EmailExistsSchema, { exists: !!found });
  },
);

router.get(
  "/authors/search",
  requirePermission("members.read"),
  validate("query", z.object({ q: z.string().default("") })),
  async (c) => {
    const { q } = c.req.valid("query");
    const results = await searchAuthorPool(q);
    return respond(c, z.array(AuthorCandidateSchema), results);
  },
);

router.get("/:id", requirePermission("members.read"), validate("param", IdParam), async (c) => {
  const { id } = c.req.valid("param");
  const member = await getAdminMember(id);
  if (!member) throw notFound();
  return respond(c, AdminMemberSchema, member);
});

router.get("/:id/publishability", requirePermission("members.read"), validate("param", IdParam), async (c) => {
  const { id } = c.req.valid("param");
  const publishability = await getMemberPublishability(id);
  return respond(c, MemberPublishabilitySchema, publishability);
});

router.post("/", requirePermission("members.write"), validate("json", MemberCreateBody), async (c) => {
  const id = await createMember(c.req.valid("json"));
  return created(c, id);
});

router.put(
  "/:id",
  requirePermission("members.write"),
  validate("param", IdParam),
  validate("json", MemberBody),
  async (c) => {
    const { id } = c.req.valid("param");
    if (!(await memberExists(id))) throw notFound();
    await updateMember(id, c.req.valid("json"));
    return ok(c);
  },
);

router.delete("/:id", requirePermission("members.write"), validate("param", IdParam), async (c) => {
  const { id } = c.req.valid("param");
  await deleteMember(id);
  return ok(c);
});

export default router;
