import { z } from "zod";

import { LinkSchema, TextSchema } from "../public/common.js";
import { PublicEquipmentSchema } from "../public/group.js";
import { LineGlyphSchema, MethodGlyphSchema } from "../public/research.js";

/**
 * A write carries one entry per supported locale, keyed by locale. The API checks the keys against
 * its SUPPORTED_LOCALES setting, so the record type stays open here.
 */
export type Translations<T> = Record<string, T>;

export function translationsOf<T extends z.ZodType>(schema: T) {
  return z.record(z.string(), schema);
}

export const ResearchLineTranslationSchema = z.object({
  name: TextSchema,
  description: TextSchema,
  systems: TextSchema,
  thesisTopics: z.array(TextSchema),
});
export type ResearchLineTranslation = z.infer<typeof ResearchLineTranslationSchema>;

export const MethodTranslationSchema = z.object({
  name: TextSchema,
  summary: TextSchema,
  description: TextSchema,
});
export type MethodTranslation = z.infer<typeof MethodTranslationSchema>;

export const SoftwareTranslationSchema = z.object({
  name: TextSchema,
  description: TextSchema,
});
export type SoftwareTranslation = z.infer<typeof SoftwareTranslationSchema>;

export const EquipmentFieldsSchema = z.object({
  name: TextSchema,
  cpu: TextSchema,
  gpu: TextSchema.optional(),
  ram: TextSchema,
  storage: TextSchema,
});
export type EquipmentFields = z.infer<typeof EquipmentFieldsSchema>;

/** A create names the group the new row belongs to. */
export function inGroup<S extends z.ZodRawShape>(schema: z.ZodObject<S>) {
  return z.object({ ...schema.shape, groupId: z.number().int() });
}
export type InGroup<T> = T & { groupId: number };

const LinkedIdsSchema = z.array(z.number().int().positive());

export const ResearchLineWriteSchema = z.object({
  translations: translationsOf(ResearchLineTranslationSchema),
  glyph: LineGlyphSchema.nullable(),
  methodIds: LinkedIdsSchema,
});
export const MethodWriteSchema = z.object({
  translations: translationsOf(MethodTranslationSchema),
  glyph: MethodGlyphSchema.nullable(),
  softwareIds: LinkedIdsSchema,
});
export const SoftwareWriteSchema = z.object({
  translations: translationsOf(SoftwareTranslationSchema),
  moreInfo: LinkSchema.nullable(),
});

export type ResearchLineWrite = z.infer<typeof ResearchLineWriteSchema>;
export type MethodWrite = z.infer<typeof MethodWriteSchema>;
export type SoftwareWrite = z.infer<typeof SoftwareWriteSchema>;

function adminContentView<T extends z.ZodType>(translation: T) {
  return z.object({
    id: z.number(),
    groupId: z.number(),
    createdAt: z.string(),
    updatedAt: z.string(),
    translations: translationsOf(translation),
  });
}

const NamedTextSchema = z.object({ name: z.string(), description: z.string() });

export const AdminResearchLineSchema = adminContentView(
  NamedTextSchema.extend({ systems: z.string(), thesisTopics: z.array(z.string()) }),
).extend({
  asset: z.string().nullable(),
  glyph: LineGlyphSchema.nullable(),
  methodIds: z.array(z.number()),
});
export const AdminMethodSchema = adminContentView(NamedTextSchema.extend({ summary: z.string() })).extend({
  asset: z.string().nullable(),
  glyph: MethodGlyphSchema.nullable(),
  softwareIds: z.array(z.number()),
});
export const AdminSoftwareSchema = adminContentView(NamedTextSchema).extend({ moreInfo: z.string().nullable() });
export const AdminEquipmentSchema = PublicEquipmentSchema;

export type AdminResearchLine = z.infer<typeof AdminResearchLineSchema>;
export type AdminMethod = z.infer<typeof AdminMethodSchema>;
export type AdminSoftware = z.infer<typeof AdminSoftwareSchema>;
export type AdminEquipment = z.infer<typeof AdminEquipmentSchema>;
