import * as z from "zod";

import { PublicNewsListItemSchema } from "./news.js";
import { PublicProjectSchema } from "./project.js";
import { PublicationCountsSchema, PublicPublicationWithAuthorsSchema } from "./publication.js";
import { TopicGlyphSchema } from "./research.js";

export const PublicGroupTopicSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  asset: z.string().nullable(),
  glyph: TopicGlyphSchema.nullable(),
  groupId: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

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
  researchLines: z.array(PublicGroupTopicSchema),
  methods: z.array(PublicGroupTopicSchema),
  groupPhoto: z.string().nullable(),
});

export type PublicGroupTopic = z.infer<typeof PublicGroupTopicSchema>;
export type PublicHome = z.infer<typeof PublicHomeSchema>;
