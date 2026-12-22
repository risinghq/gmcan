import * as z from "zod";

import { type Translations, translationsOf } from "../common/locale.js";
import { TextSchema } from "../public/common.js";

export const JournalSchema = z.object({ id: z.number(), name: z.string() });
export const JournalWriteSchema = z.object({ name: z.string().min(1) });

export const UniversityTranslationSchema = z.object({ name: TextSchema });
export type UniversityTranslation = z.infer<typeof UniversityTranslationSchema>;

export const EventTranslationSchema = z.object({ name: TextSchema, city: TextSchema, country: TextSchema });
export type EventTranslation = z.infer<typeof EventTranslationSchema>;

export type UniversityTranslations = Translations<UniversityTranslation>;
export type EventTranslations = Translations<EventTranslation>;

export const UniversityWriteSchema = z.object({ translations: translationsOf(UniversityTranslationSchema) });
export const EventWriteSchema = z.object({ translations: translationsOf(EventTranslationSchema) });

export const AdminUniversitySchema = z.object({
  id: z.number(),
  translations: translationsOf(z.object({ name: z.string() })),
});

export const AdminEventSchema = z.object({
  id: z.number(),
  translations: translationsOf(z.object({ name: z.string(), city: z.string(), country: z.string() })),
});

export type Journal = z.infer<typeof JournalSchema>;
export type JournalWrite = z.infer<typeof JournalWriteSchema>;
export type UniversityWrite = z.infer<typeof UniversityWriteSchema>;
export type EventWrite = z.infer<typeof EventWriteSchema>;
export type AdminUniversity = z.infer<typeof AdminUniversitySchema>;
export type AdminEvent = z.infer<typeof AdminEventSchema>;
