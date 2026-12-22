import * as z from "zod";

import { translationsOf } from "../common/locale.js";
import {
  GenderCodeSchema,
  MemberTypeCodeSchema,
  PrefixCodeSchema,
  RoleCodeSchema,
  DateSchema,
  PasswordSchema,
  TextSchema,
} from "../public/common.js";

export const MemberTranslationSchema = z.object({ bio: TextSchema.max(500) });
export type MemberTranslation = z.infer<typeof MemberTranslationSchema>;

export const MemberProfileFieldsSchema = z.object({
  email: z.email(),
  /** The given names, a middle name included. */
  firstName: TextSchema,
  lastName: TextSchema,
  maternalName: TextSchema.nullable(),
  birthDate: DateSchema.nullable(),
  prefixCode: PrefixCodeSchema.nullable(),
  genderCode: GenderCodeSchema.nullable(),
});

const translations = translationsOf(MemberTranslationSchema);

export const MemberProfileWriteSchema = MemberProfileFieldsSchema.extend({ translations });
export type MemberProfileWrite = z.infer<typeof MemberProfileWriteSchema>;

export const MemberAdminFieldsSchema = MemberProfileFieldsSchema.extend({
  isActive: z.union([z.literal(0), z.literal(1)]),
  roleCode: RoleCodeSchema,
  memberTypeCode: MemberTypeCodeSchema,
});

/** The DNI is fixed at creation. */
export const MemberWriteSchema = MemberAdminFieldsSchema.extend({ translations });
export type MemberWrite = z.infer<typeof MemberWriteSchema>;

export const MemberCreateFieldsSchema = MemberAdminFieldsSchema.extend({
  dni: TextSchema,
  password: PasswordSchema,
});

export const MemberCreateSchema = MemberCreateFieldsSchema.extend({ translations });
export type MemberCreate = z.infer<typeof MemberCreateSchema>;

export const AdminMemberListQuerySchema = z.object({
  q: z.string().optional(),
  isActive: z.coerce
    .number()
    .pipe(z.union([z.literal(0), z.literal(1)]))
    .optional(),
  memberTypeCode: MemberTypeCodeSchema.optional(),
});
export const EmailQuerySchema = z.object({ email: z.string().min(1) });
export const AuthorSearchQuerySchema = z.object({ q: z.string().default("") });
export const PasswordWriteSchema = z.object({ password: PasswordSchema });
export const PasswordChangeSchema = PasswordWriteSchema.extend({ currentPassword: z.string().min(1).max(256) });

export const AdminMemberSchema = MemberAdminFieldsSchema.extend({
  id: z.number(),
  dni: z.string(),
  photoUrl: z.string().nullable(),
  /** The member has news, publications or projects, so the API refuses to delete them. */
  inUse: z.boolean(),
  translations: translationsOf(z.object({ bio: z.string() })),
});

export const EmailExistsSchema = z.object({ exists: z.boolean() });

export type AdminMember = z.infer<typeof AdminMemberSchema>;
export type EmailExists = z.infer<typeof EmailExistsSchema>;

export const MemberPublishabilitySchema = z.object({
  publishable: z.boolean(),
  /** The names of the fields that keep the member off the public site. */
  missing: z.array(z.string()),
});

export const AdminMemberListItemSchema = z.object({
  id: z.number(),
  dni: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  maternalName: z.string().nullable(),
  birthDate: z.string().nullable(),
  bio: z.string(),
  isActive: z.number(),
  roleCode: RoleCodeSchema,
  memberTypeCode: MemberTypeCodeSchema,
  memberTypeName: z.string(),
  prefixCode: PrefixCodeSchema.nullable(),
  prefixName: z.string().nullable(),
  photoUrl: z.string().nullable(),
  publishability: MemberPublishabilitySchema,
});

export type MemberPublishability = z.infer<typeof MemberPublishabilitySchema>;
export type AdminMemberListItem = z.infer<typeof AdminMemberListItemSchema>;
