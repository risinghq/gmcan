import { z } from "zod";

import { PublicPublicationSchema } from "./publication.js";

export const LINE_GLYPHS = ["nanoparticles", "hexagonal", "magnetism"] as const;
export const METHOD_GLYPHS = ["molecular-dynamics", "density-functional", "monte-carlo", "spin-dynamics"] as const;

/** The drawn figure a topic shows in place of its photo. */
export const LineGlyphSchema = z.enum(LINE_GLYPHS);
export const MethodGlyphSchema = z.enum(METHOD_GLYPHS);
export const TopicGlyphSchema = z.enum([...LINE_GLYPHS, ...METHOD_GLYPHS]);

export type LineGlyph = z.infer<typeof LineGlyphSchema>;
export type MethodGlyph = z.infer<typeof MethodGlyphSchema>;
export type TopicGlyph = z.infer<typeof TopicGlyphSchema>;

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
  glyph: LineGlyphSchema.nullable(),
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
  glyph: MethodGlyphSchema.nullable(),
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
