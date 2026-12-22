import * as z from "zod";

import { NewsKindCodeSchema, NewsStatusCodeSchema } from "./common.js";
import { PublicMemberSchema } from "./member.js";
import { PublicProjectSchema } from "./project.js";
import { PublicPublicationWithAuthorsSchema } from "./publication.js";

export const GlobalSearchResultsSchema = z.object({
  publications: z.array(PublicPublicationWithAuthorsSchema.omit({ updatedAt: true, createdAt: true })),
  members: z.array(PublicMemberSchema),
  news: z.array(
    z.object({
      id: z.number(),
      slug: z.string(),
      title: z.string(),
      publishedAt: z.string(),
      asset: z.string().nullable(),
      newsKindCode: NewsKindCodeSchema,
      statusCode: NewsStatusCodeSchema,
      authorName: z.string(),
    }),
  ),
  projects: z.array(PublicProjectSchema.omit({ createdAt: true, updatedAt: true })),
});

export type GlobalSearchResults = z.infer<typeof GlobalSearchResultsSchema>;

/** `types` is a comma-separated list of result groups. */
export const GlobalSearchQuerySchema = z.object({
  q: z.string().default(""),
  types: z.string().default("publications,members,news,projects"),
});
