import { z } from "zod";

import { type NewsKindCode, NewsKindCodeSchema, type NewsStatusCode, NewsStatusCodeSchema } from "../public/common.js";
import type { Translations } from "./content.js";

export const NewsTranslationSchema = z.object({
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  body: z.string().trim().min(1),
});
export type NewsTranslation = z.infer<typeof NewsTranslationSchema>;

export const NewsWriteFieldsSchema = z.object({
  statusCode: NewsStatusCodeSchema,
  /** A `YYYY-MM-DD` date. A create without one is published today. */
  publishedAt: z.string().optional(),
  authorId: z.number().int(),
  newsKindCode: NewsKindCodeSchema,
  priority: z.number().int().optional(),
});

export interface NewsWrite extends z.infer<typeof NewsWriteFieldsSchema> {
  translations: Translations<NewsTranslation>;
}

export interface AdminNews {
  id: number;
  statusCode: NewsStatusCode;
  publishedAt: string;
  priority: number | null;
  authorId: number;
  newsKindCode: NewsKindCode;
  createdAt: string;
  updatedAt: string;
  translations: Translations<NewsTranslation>;
  asset: string | null;
}

export const AdminNewsSortBySchema = z.enum(["publishedAt", "title", "statusCode", "authorName", "categoryName"]);

export const AdminNewsListQuerySchema = z.object({
  q: z.string().trim().optional(),
  statusCode: NewsStatusCodeSchema.optional(),
  newsKindCode: NewsKindCodeSchema.optional(),
  authorId: z.coerce.number().int().optional(),
  sortBy: AdminNewsSortBySchema.default("publishedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().default(10),
});

export const AdminNewsListItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  publishedAt: z.string(),
  statusCode: NewsStatusCodeSchema,
  authorId: z.number(),
  newsKindCode: NewsKindCodeSchema,
  statusLabel: z.string(),
  /** Null when the news kind has no translation in the request locale. */
  categoryName: z.string().nullable(),
  authorName: z.string(),
  authorPhotoUrl: z.string().nullable(),
  authorPhotoAlt: z.string(),
});

export const AdminNewsListResponseSchema = z.object({
  items: z.array(AdminNewsListItemSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

export type AdminNewsSortBy = z.infer<typeof AdminNewsSortBySchema>;
export type AdminNewsListQuery = z.infer<typeof AdminNewsListQuerySchema>;
export type AdminNewsListQueryInput = z.input<typeof AdminNewsListQuerySchema>;
export type AdminNewsListItem = z.infer<typeof AdminNewsListItemSchema>;
export type AdminNewsListResponse = z.infer<typeof AdminNewsListResponseSchema>;
