import { z } from "zod";

import { PublicPublicationSchema } from "./publication.js";

export const ResearchRefSchema = z.object({ id: z.number(), name: z.string() });

export const ResearchPublicationSchema = PublicPublicationSchema.pick({
  id: true,
  title: true,
  doi: true,
  publishedAt: true,
  kindCode: true,
  subtype: true,
});

export const OngoingProjectRefSchema = z.object({ code: z.string(), title: z.string() });

export const PublicResearchLineSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  systems: z.string(),
  thesisTopics: z.array(z.string()),
  asset: z.string().nullable(),
  methods: z.array(ResearchRefSchema),
  publications: z.array(ResearchPublicationSchema),
  ongoingProjects: z.array(OngoingProjectRefSchema),
});

export const PublicMethodSchema = z.object({
  id: z.number(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  asset: z.string().nullable(),
  lines: z.array(ResearchRefSchema),
  software: z.array(ResearchRefSchema),
});

export const PublicResearchSchema = z.object({
  lines: z.array(PublicResearchLineSchema),
  methods: z.array(PublicMethodSchema),
});

export type ResearchRef = z.infer<typeof ResearchRefSchema>;
export type ResearchPublication = z.infer<typeof ResearchPublicationSchema>;
export type OngoingProjectRef = z.infer<typeof OngoingProjectRefSchema>;
export type PublicResearchLine = z.infer<typeof PublicResearchLineSchema>;
export type PublicMethod = z.infer<typeof PublicMethodSchema>;
export type PublicResearch = z.infer<typeof PublicResearchSchema>;
