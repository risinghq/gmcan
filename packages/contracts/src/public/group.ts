import { z } from "zod";

import { TextSchema } from "./common.js";
import { ResearchRefSchema } from "./research.js";

/** A titled block on the about page: lead paragraphs, then a bullet list. */
export const AboutSectionSchema = z.object({
  introParagraphs: z.array(TextSchema),
  items: z.array(TextSchema),
});

export const PublicGroupSchema = z.object({
  id: z.number(),
  summary: z.string(),
  address: z.string(),
  email: z.string(),
  phone: z.string(),
  name: z.string(),
  fullName: z.string(),
  assets: z.object({ header: z.string().nullable(), footer: z.string().nullable() }),
  facilities: z.string(),
  publicationsSection: z.string(),
  projectsSection: z.string(),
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
  description: z.string(),
  moreInfo: z.string().nullable(),
  methods: z.array(ResearchRefSchema),
  groupId: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const PublicEquipmentSchema = z.object({
  id: z.number(),
  groupId: z.number(),
  name: z.string(),
  cpu: z.string(),
  gpu: z.string().nullable(),
  ram: z.string(),
  storage: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AboutSection = z.infer<typeof AboutSectionSchema>;
export type PublicGroup = z.infer<typeof PublicGroupSchema>;
export type PublicAbout = z.infer<typeof PublicAboutSchema>;
export type PublicSoftware = z.infer<typeof PublicSoftwareSchema>;
export type PublicEquipment = z.infer<typeof PublicEquipmentSchema>;
