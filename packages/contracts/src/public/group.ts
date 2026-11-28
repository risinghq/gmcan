import { z } from "zod";

const line = z.string().trim().min(1);

/** A titled block on the about page: lead paragraphs, then a bullet list. */
export const AboutSectionSchema = z.object({
  introParagraphs: z.array(line),
  items: z.array(line),
});

/** Absent optional sections are null, so the site hides them. */
export const PublicGroupSchema = z.object({
  id: z.number(),
  summary: z.string(),
  address: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  name: z.string(),
  fullName: z.string(),
  assets: z.object({ facilities: z.string().nullable(), header: z.string().nullable(), footer: z.string().nullable() }),
  facilities: z.string().nullable(),
  futureWork: z.string().nullable(),
  publicationsSection: z.string().nullable(),
  projectsSection: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const PublicAboutSchema = z.object({
  id: z.number(),
  description: z.string(),
  objectivesContent: AboutSectionSchema,
  servicesContent: AboutSectionSchema,
  asset: z.string().nullable(),
  groupId: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const PublicSoftwareSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  moreInfo: z.string().nullable(),
  groupId: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const PublicEquipmentSchema = z.object({
  id: z.number(),
  groupId: z.number(),
  name: z.string(),
  cpu: z.string().nullable(),
  gpu: z.string().nullable(),
  ram: z.string().nullable(),
  storage: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AboutSection = z.infer<typeof AboutSectionSchema>;
export type PublicGroup = z.infer<typeof PublicGroupSchema>;
export type PublicAbout = z.infer<typeof PublicAboutSchema>;
export type PublicSoftware = z.infer<typeof PublicSoftwareSchema>;
export type PublicEquipment = z.infer<typeof PublicEquipmentSchema>;
