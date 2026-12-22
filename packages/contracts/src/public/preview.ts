import * as z from "zod";

import { PublicMethodSchema } from "./research.js";

/** What a news page shows. A draft may leave any text empty. */
export const NewsArticleSchema = z.object({
  title: z.string(),
  summary: z.string(),
  body: z.string(),
  asset: z.string().nullable(),
  publishedAt: z.iso.date(),
  newsKindName: z.string(),
  authorName: z.string(),
  authorSlug: z.string(),
  authorPhotoUrl: z.string().nullable(),
});

/** What the "about" page shows, except the group's email. A draft may leave any text empty. */
export const AboutArticleSchema = z.object({
  lead: z.string(),
  description: z.string(),
  photoCaption: z.string(),
  objectives: z.array(z.string()),
  servicesLead: z.string(),
  services: z.array(z.object({ title: z.string(), description: z.string() })),
  asset: z.string().nullable(),
});

/** An unsaved draft, posted as JSON to `/preview`, which answers with the page it would make. */
export const PreviewDraftSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("news"), content: NewsArticleSchema }),
  z.object({ kind: z.literal("about"), content: AboutArticleSchema }),
  z.object({ kind: z.literal("method"), content: PublicMethodSchema }),
]);

export type NewsArticle = z.infer<typeof NewsArticleSchema>;
export type AboutArticle = z.infer<typeof AboutArticleSchema>;
export type PreviewDraft = z.infer<typeof PreviewDraftSchema>;
