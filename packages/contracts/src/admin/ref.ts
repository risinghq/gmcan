import { z } from "zod";

import { translationsOf } from "./content.js";

export const JournalSchema = z.object({ id: z.number(), name: z.string() });

export const AdminUniversitySchema = z.object({
  id: z.number(),
  translations: translationsOf(z.object({ name: z.string() })),
});

/** A locale without a city or country omits the key. */
export const AdminEventSchema = z.object({
  id: z.number(),
  translations: translationsOf(
    z.object({ name: z.string(), city: z.string().optional(), country: z.string().optional() }),
  ),
});

export type Journal = z.infer<typeof JournalSchema>;
export type AdminUniversity = z.infer<typeof AdminUniversitySchema>;
export type AdminEvent = z.infer<typeof AdminEventSchema>;
