import * as z from "zod";

import { YEAR_PATTERN } from "../common/codes.js";
import { NewsKindCodeSchema, NewsStatusCodeSchema } from "./common.js";

/** The year a news item was published, as four digits. */
export const NewsYearSchema = z.string().regex(YEAR_PATTERN);

export const PublicNewsListQuerySchema = z.object({
  q: z.string().trim().optional(),
  newsKindCode: NewsKindCodeSchema.optional(),
  year: NewsYearSchema.optional(),
  sortBy: z.enum(["publishedAt", "title"]).default("publishedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().default(10),
});

export const PublicNewsListItemSchema = z.object({
  id: z.number(),
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  publishedAt: z.string(),
  asset: z.string().nullable(),
  authorId: z.number(),
  authorSlug: z.string(),
  newsKindCode: NewsKindCodeSchema,
  authorName: z.string(),
  authorPhotoUrl: z.string().nullable(),
  newsKindName: z.string(),
});

export const PublicNewsListResponseSchema = z.object({
  items: z.array(PublicNewsListItemSchema),
  total: z.number(),
  counts: z.record(NewsKindCodeSchema, z.number()),
  /** Every year with news that match `q`, newest first. */
  years: z.array(NewsYearSchema),
  page: z.number(),
  pageSize: z.number(),
});

export const PublicNewsDetailSchema = PublicNewsListItemSchema.extend({
  body: z.string(),
  statusCode: NewsStatusCodeSchema,
  updatedAt: z.string().nullable(),
  createdAt: z.string().nullable(),
});

export type PublicNewsListQuery = z.infer<typeof PublicNewsListQuerySchema>;
export type PublicNewsListQueryInput = z.input<typeof PublicNewsListQuerySchema>;
export type PublicNewsListItem = z.infer<typeof PublicNewsListItemSchema>;
export type PublicNewsListResponse = z.infer<typeof PublicNewsListResponseSchema>;
export type PublicNewsDetail = z.infer<typeof PublicNewsDetailSchema>;
