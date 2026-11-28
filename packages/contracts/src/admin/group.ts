import { z } from "zod";

import { TextSchema } from "../public/common.js";
import { AboutSectionSchema } from "../public/group.js";
import { translationsOf } from "./content.js";

export const GroupTranslationSchema = z.object({
  summary: TextSchema,
  facilities: TextSchema,
  futureWork: TextSchema,
  publicationsSection: TextSchema,
  projectsSection: TextSchema,
});
export type GroupTranslation = z.infer<typeof GroupTranslationSchema>;

export const GroupFieldsSchema = z.object({
  email: z.email(),
  phone: TextSchema,
});
export type GroupFields = z.infer<typeof GroupFieldsSchema>;

export const AboutTranslationSchema = z.object({
  description: TextSchema,
  objectivesContent: AboutSectionSchema,
  servicesContent: AboutSectionSchema,
});
export type AboutTranslation = z.infer<typeof AboutTranslationSchema>;

/** A write replaces every field and translation of the group. */
export const GroupWriteSchema = GroupFieldsSchema.extend({ translations: translationsOf(GroupTranslationSchema) });
export type GroupWrite = z.infer<typeof GroupWriteSchema>;

/** A write replaces every translation of the about page. */
export const AboutWriteSchema = z.object({ translations: translationsOf(AboutTranslationSchema) });
export type AboutWrite = z.infer<typeof AboutWriteSchema>;

export const GroupAssetsSchema = z.object({
  facilities: z.string().nullable(),
  header: z.string().nullable(),
  footer: z.string().nullable(),
});

export const AdminGroupSchema = GroupFieldsSchema.extend({
  id: z.number(),
  shortName: z.string(),
  fullName: z.string(),
  assets: GroupAssetsSchema,
  translations: translationsOf(GroupTranslationSchema),
});

export const AdminAboutSchema = z.object({
  id: z.number(),
  groupId: z.number(),
  asset: z.string().nullable(),
  translations: translationsOf(AboutTranslationSchema),
});

export type GroupAssets = z.infer<typeof GroupAssetsSchema>;
export type AdminGroup = z.infer<typeof AdminGroupSchema>;
export type AdminAbout = z.infer<typeof AdminAboutSchema>;
