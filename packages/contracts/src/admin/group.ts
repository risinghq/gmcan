import { z } from "zod";

import { AboutSectionSchema } from "../public/group.js";
import { type Translations, translationsOf } from "./content.js";

const line = z.string().trim().min(1);

/** An empty optional section is stored as absent, so the public site hides it. */
export const GroupTranslationSchema = z.object({
  summary: line,
  facilities: z.string(),
  futureWork: z.string(),
  publicationsSection: z.string(),
  projectsSection: z.string(),
});
export type GroupTranslation = z.infer<typeof GroupTranslationSchema>;

export const GroupFieldsSchema = z.object({
  email: z.string().trim(),
  phone: z.string().trim(),
});
export type GroupFields = z.infer<typeof GroupFieldsSchema>;

export const AboutTranslationSchema = z.object({
  description: line,
  objectivesContent: AboutSectionSchema,
  servicesContent: AboutSectionSchema,
});
export type AboutTranslation = z.infer<typeof AboutTranslationSchema>;

/** A write replaces every field and translation of the group. */
export interface GroupWrite extends GroupFields {
  translations: Translations<GroupTranslation>;
}

/** A write replaces every translation of the about page. */
export interface AboutWrite {
  translations: Translations<AboutTranslation>;
}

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
