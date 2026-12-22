import * as z from "zod";

import { translationsOf } from "../common/locale.js";
import {
  DateSchema,
  DoiSchema,
  LinkSchema,
  PublicationKindCodeSchema,
  TextSchema,
  ThesisKindCodeSchema,
} from "../public/common.js";

export const PublicationTranslationSchema = z.object({
  title: TextSchema,
  abstract: TextSchema,
});
export type PublicationTranslation = z.infer<typeof PublicationTranslationSchema>;

/** An author in byline order: the first author has order 1. */
export const PublicationAuthorWriteSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("registered"), memberId: z.number().int(), authorOrder: z.number().int().min(1) }),
  z.object({
    kind: z.literal("external"),
    externalName: TextSchema,
    authorOrder: z.number().int().min(1),
  }),
]);
export type PublicationAuthorWrite = z.infer<typeof PublicationAuthorWriteSchema>;

/**
 * A registered candidate is a member. An external candidate is a name an earlier byline already
 * used.
 */
export const AuthorCandidateSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("registered"),
    memberId: z.number(),
    name: z.string(),
    photoUrl: z.string().nullable(),
  }),
  z.object({ kind: z.literal("external"), name: z.string() }),
]);
export type AuthorCandidate = z.infer<typeof AuthorCandidateSchema>;

export const PublicationSubtypeWriteSchema = z.discriminatedUnion("kindCode", [
  z.object({
    kindCode: z.literal("journal_article"),
    journalArticle: z.object({
      journalId: z.number().int().positive(),
      issue: z.number().int().positive(),
    }),
  }),
  z.object({
    kindCode: z.literal("conference_paper"),
    conferencePaper: z.object({ eventId: z.number().int().positive() }),
  }),
  z.object({
    kindCode: z.literal("thesis"),
    thesis: z.object({ universityId: z.number().int().positive(), thesisKindCode: ThesisKindCodeSchema }),
  }),
]);
export type PublicationSubtypeWrite = z.infer<typeof PublicationSubtypeWriteSchema>;

export const PublicationWriteFieldsSchema = z.object({
  doi: DoiSchema.nullable(),
  url: LinkSchema.nullable(),
  publishedAt: DateSchema,
  subtype: PublicationSubtypeWriteSchema,
  /** The whole byline. A write replaces the stored authors. */
  authors: z.array(PublicationAuthorWriteSchema).min(1),
  researchLineIds: z.array(z.number().int().positive()),
});

export const PublicationWriteSchema = PublicationWriteFieldsSchema.extend({
  translations: translationsOf(PublicationTranslationSchema),
});
export type PublicationWrite = z.infer<typeof PublicationWriteSchema>;

/** `asset` is the link to the attached PDF. */
export const AdminPublicationSchema = PublicationWriteFieldsSchema.extend({
  id: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  translations: translationsOf(z.object({ title: z.string(), abstract: z.string() })),
  asset: z.string().nullable(),
});
export type AdminPublication = z.infer<typeof AdminPublicationSchema>;

export const AdminPublicationSubtypeSchema = z.discriminatedUnion("kindCode", [
  z.object({
    kindCode: z.literal("journal_article"),
    journalArticle: z.object({
      journalId: z.number(),
      journalName: z.string(),
      issue: z.number(),
    }),
  }),
  z.object({
    kindCode: z.literal("conference_paper"),
    conferencePaper: z.object({
      eventId: z.number(),
      eventName: z.string(),
    }),
  }),
  z.object({
    kindCode: z.literal("thesis"),
    thesis: z.object({
      universityId: z.number(),
      universityName: z.string(),
      thesisKindCode: ThesisKindCodeSchema,
      thesisKindName: z.string(),
    }),
  }),
]);

export const AdminPublicationListItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  publishedAt: z.string(),
  kindCode: PublicationKindCodeSchema,
  subtype: AdminPublicationSubtypeSchema,
  eventName: z.string(),
  journalName: z.string(),
  universityName: z.string(),
  thesisKindName: z.string(),
  doi: z.string().nullable(),
  firstAuthorName: z.string(),
  firstAuthorPhotoUrl: z.string().nullable(),
  authorNames: z.array(z.string()),
});

export const AdminPublicationListQuerySchema = z.object({
  kindCode: PublicationKindCodeSchema.optional(),
  eventId: z.coerce.number().int().positive().optional(),
  journalId: z.coerce.number().int().positive().optional(),
  universityId: z.coerce.number().int().positive().optional(),
  q: z.string().trim().min(1).optional(),
});

export type AdminPublicationSubtype = z.infer<typeof AdminPublicationSubtypeSchema>;
export type AdminPublicationListItem = z.infer<typeof AdminPublicationListItemSchema>;
export type AdminPublicationListQuery = z.infer<typeof AdminPublicationListQuerySchema>;
