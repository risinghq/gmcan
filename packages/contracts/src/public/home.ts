import * as z from "zod";

import { PublicNewsListItemSchema } from "./news.js";
import { PublicProjectSchema } from "./project.js";
import { PublicationCountsSchema, PublicPublicationWithAuthorsSchema } from "./publication.js";
import { TopicGlyphSchema } from "./research.js";

const HomeTopicSchema = z.object({
  id: z.number(),
  name: z.string(),
  asset: z.string().nullable(),
  glyph: TopicGlyphSchema.nullable(),
});

export const HomeLineSchema = HomeTopicSchema.extend({ description: z.string() });
export const HomeMethodSchema = HomeTopicSchema.extend({ summary: z.string() });

export const HOME_PUBLICATIONS = 3;
export const HOME_PROJECTS = 1;
export const HOME_NEWS = 3;

/** What the home page shows: recent items only, and counts instead of the lists they summarize. */
export const PublicHomeSchema = z.object({
  memberCount: z.number().int().nonnegative(),
  publicationCounts: PublicationCountsSchema,
  publications: z.array(PublicPublicationWithAuthorsSchema).max(HOME_PUBLICATIONS),
  ongoingProjects: z.array(PublicProjectSchema).max(HOME_PROJECTS),
  news: z.array(PublicNewsListItemSchema).max(HOME_NEWS),
  newsCount: z.number().int().nonnegative(),
  researchLines: z.array(HomeLineSchema),
  methods: z.array(HomeMethodSchema),
  groupPhoto: z.string().nullable(),
});

export type HomeLine = z.infer<typeof HomeLineSchema>;
export type HomeMethod = z.infer<typeof HomeMethodSchema>;
export type PublicHome = z.infer<typeof PublicHomeSchema>;
