import { z } from "zod";

import { GenderCodeSchema, MemberTypeCodeSchema, PrefixCodeSchema, RoleCodeSchema } from "../public/common.js";
import { type Translations, translationsOf } from "./content.js";

export const MemberTranslationSchema = z.object({ bio: z.string().trim().max(500) });
export type MemberTranslation = z.infer<typeof MemberTranslationSchema>;

export const MemberProfileFieldsSchema = z.object({
  email: z.email(),
  /** The given names, a middle name included. */
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  maternalName: z.string().trim().nullable(),
  /** A `YYYY-MM-DD` date. */
  birthDate: z.string().nullable(),
  prefixCode: PrefixCodeSchema.nullable(),
  genderCode: GenderCodeSchema.nullable(),
});

export interface MemberProfileWrite extends z.infer<typeof MemberProfileFieldsSchema> {
  translations: Translations<MemberTranslation>;
}

export const MemberAdminFieldsSchema = MemberProfileFieldsSchema.extend({
  isActive: z.union([z.literal(0), z.literal(1)]),
  roleCode: RoleCodeSchema,
  memberTypeCode: MemberTypeCodeSchema,
});

/** The DNI is fixed at creation. */
export interface MemberWrite extends z.infer<typeof MemberAdminFieldsSchema> {
  translations: Translations<MemberTranslation>;
}

export const MemberCreateFieldsSchema = MemberAdminFieldsSchema.extend({
  dni: z.string().trim().min(1),
  password: z.string().min(1),
});

export interface MemberCreate extends z.infer<typeof MemberCreateFieldsSchema> {
  translations: Translations<MemberTranslation>;
}

export const AdminMemberSchema = MemberAdminFieldsSchema.extend({
  id: z.number(),
  dni: z.string(),
  photoUrl: z.string().nullable(),
  photoAlt: z.string(),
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
  bio: z.string().nullable(),
  isActive: z.number(),
  roleCode: RoleCodeSchema,
  memberTypeCode: MemberTypeCodeSchema,
  memberTypeName: z.string(),
  prefixCode: PrefixCodeSchema.nullable(),
  prefixName: z.string().nullable(),
  photoUrl: z.string().nullable(),
  photoAlt: z.string(),
  publishability: MemberPublishabilitySchema,
});

export type MemberPublishability = z.infer<typeof MemberPublishabilitySchema>;
export type AdminMemberListItem = z.infer<typeof AdminMemberListItemSchema>;
