import * as z from "zod";

import { type Translations, translationsOf } from "../common/locale.js";
import { TextSchema } from "../public/common.js";

/** Marks an item other records use, which the API refuses to delete. */
const inUse = { inUse: z.boolean() };

export const JournalSchema = z.object({ id: z.number(), name: z.string() });
export const AdminJournalSchema = JournalSchema.extend(inUse);
export const JournalWriteSchema = z.object({ name: TextSchema });

export const FundingSourceSchema = z.object({ id: z.number(), name: z.string() });
export const AdminFundingSourceSchema = FundingSourceSchema.extend(inUse);
export const FundingSourceWriteSchema = z.object({ name: TextSchema });

export const UniversityTranslationSchema = z.object({ name: TextSchema });
export type UniversityTranslation = z.infer<typeof UniversityTranslationSchema>;

export const EventTranslationSchema = z.object({ name: TextSchema, city: TextSchema, country: TextSchema });
export type EventTranslation = z.infer<typeof EventTranslationSchema>;

export type UniversityTranslations = Translations<UniversityTranslation>;
export type EventTranslations = Translations<EventTranslation>;

export const UniversityWriteSchema = z.object({ translations: translationsOf(UniversityTranslationSchema) });
export const EventWriteSchema = z.object({ translations: translationsOf(EventTranslationSchema) });

export const UniversitySchema = z.object({
  id: z.number(),
  translations: translationsOf(z.object({ name: z.string() })),
});
export const AdminUniversitySchema = UniversitySchema.extend(inUse);

export const AdminEventSchema = z.object({
  id: z.number(),
  translations: translationsOf(z.object({ name: z.string(), city: z.string(), country: z.string() })),
  ...inUse,
});

export type Journal = z.infer<typeof JournalSchema>;
export type AdminJournal = z.infer<typeof AdminJournalSchema>;
export type FundingSource = z.infer<typeof FundingSourceSchema>;
export type AdminFundingSource = z.infer<typeof AdminFundingSourceSchema>;
export type FundingSourceWrite = z.infer<typeof FundingSourceWriteSchema>;
export type University = z.infer<typeof UniversitySchema>;
export type JournalWrite = z.infer<typeof JournalWriteSchema>;
export type UniversityWrite = z.infer<typeof UniversityWriteSchema>;
export type EventWrite = z.infer<typeof EventWriteSchema>;
export type AdminUniversity = z.infer<typeof AdminUniversitySchema>;
export type AdminEvent = z.infer<typeof AdminEventSchema>;
