import * as z from "zod";

import { DEFAULT_LOCALE, LOCALES, translationsOf } from "../common/locale.js";
import { DateSchema, NewsKindCodeSchema, NewsStatusCodeSchema } from "../public/common.js";
import { NewsYearSchema } from "../public/news.js";

const NewsTextSchema = z.string().trim();

export const NewsTranslationSchema = z.object({
  title: NewsTextSchema,
  summary: NewsTextSchema,
  body: NewsTextSchema,
});
export type NewsTranslation = z.infer<typeof NewsTranslationSchema>;

export const NewsWriteFieldsSchema = z.object({
  statusCode: NewsStatusCodeSchema,
  /** A create without one is published today. */
  publishedAt: DateSchema.optional(),
  authorId: z.number().int(),
  newsKindCode: NewsKindCodeSchema,
});

/** A draft needs only its title in the default language. Any other status needs every text in every language. */
export const NewsWriteSchema = NewsWriteFieldsSchema.extend({
  translations: translationsOf(NewsTranslationSchema),
}).superRefine(({ statusCode, translations }, ctx) => {
  for (const locale of LOCALES) {
    for (const field of ["title", "summary", "body"] as const) {
      const required = statusCode !== "draft" || (locale === DEFAULT_LOCALE && field === "title");
      if (required && !translations[locale][field]) {
        ctx.addIssue({ code: "custom", path: ["translations", locale, field], message: "Required" });
      }
    }
  }
});
export type NewsWrite = z.infer<typeof NewsWriteSchema>;

export const AdminNewsSchema = z.object({
  id: z.number(),
  statusCode: NewsStatusCodeSchema,
  publishedAt: z.string(),
  authorId: z.number(),
  newsKindCode: NewsKindCodeSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  translations: translationsOf(z.object({ title: z.string(), summary: z.string(), body: z.string() })),
  asset: z.string().nullable(),
});
export type AdminNews = z.infer<typeof AdminNewsSchema>;

export const AdminNewsSortBySchema = z.enum(["publishedAt", "title", "statusCode", "authorName", "categoryName"]);

export const AdminNewsListQuerySchema = z.object({
  q: z.string().trim().optional(),
  statusCode: NewsStatusCodeSchema.optional(),
  newsKindCode: NewsKindCodeSchema.optional(),
  authorId: z.coerce.number().int().optional(),
  year: NewsYearSchema.optional(),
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
  /** Null when the news kind has no translation in the request locale. */
  categoryName: z.string().nullable(),
  authorName: z.string(),
  authorPhotoUrl: z.string().nullable(),
});

export const AdminNewsListResponseSchema = z.object({
  items: z.array(AdminNewsListItemSchema),
  total: z.number(),
  /** Every year with news, whatever the filters, newest first. */
  years: z.array(NewsYearSchema),
  page: z.number(),
  pageSize: z.number(),
});

export type AdminNewsSortBy = z.infer<typeof AdminNewsSortBySchema>;
export type AdminNewsListQuery = z.infer<typeof AdminNewsListQuerySchema>;
export type AdminNewsListQueryInput = z.input<typeof AdminNewsListQuerySchema>;
export type AdminNewsListItem = z.infer<typeof AdminNewsListItemSchema>;
export type AdminNewsListResponse = z.infer<typeof AdminNewsListResponseSchema>;
