import { z } from "zod";

import { PublicEquipmentSchema } from "../public/group.js";

/**
 * A write carries one entry per supported locale, keyed by locale. The API checks the keys against
 * its SUPPORTED_LOCALES setting, so the record type stays open here.
 */
export type Translations<T> = Record<string, T>;

export function translationsOf<T extends z.ZodType>(schema: T) {
  return z.record(z.string(), schema);
}

export const ResearchLineTranslationSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().optional(),
});
export type ResearchLineTranslation = z.infer<typeof ResearchLineTranslationSchema>;

export const MethodTranslationSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
});
export type MethodTranslation = z.infer<typeof MethodTranslationSchema>;

export const SoftwareTranslationSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().optional(),
});
export type SoftwareTranslation = z.infer<typeof SoftwareTranslationSchema>;

export const EquipmentFieldsSchema = z.object({
  name: z.string().trim().min(1),
  cpu: z.string().optional(),
  gpu: z.string().optional(),
  ram: z.string().optional(),
  storage: z.string().optional(),
});
export type EquipmentFields = z.infer<typeof EquipmentFieldsSchema>;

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

export const AdminResearchLineSchema = adminContentView(NamedTextSchema).extend({ asset: z.string().nullable() });
export const AdminMethodSchema = adminContentView(NamedTextSchema).extend({ asset: z.string().nullable() });
export const AdminSoftwareSchema = adminContentView(NamedTextSchema).extend({ moreInfo: z.string().nullable() });
export const AdminEquipmentSchema = PublicEquipmentSchema;

export type AdminResearchLine = z.infer<typeof AdminResearchLineSchema>;
export type AdminMethod = z.infer<typeof AdminMethodSchema>;
export type AdminSoftware = z.infer<typeof AdminSoftwareSchema>;
export type AdminEquipment = z.infer<typeof AdminEquipmentSchema>;
