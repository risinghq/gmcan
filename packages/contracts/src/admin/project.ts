import * as z from "zod";

import { translationsOf } from "../common/locale.js";
import { CurrencyCodeSchema, DateSchema, ProjectStatusCodeSchema, TextSchema } from "../public/common.js";

export const ProjectTranslationSchema = z.object({
  title: TextSchema,
  description: TextSchema,
});
export type ProjectTranslation = z.infer<typeof ProjectTranslationSchema>;

export const ProjectWriteFieldsSchema = z.object({
  code: TextSchema,
  fundedAmountMinor: z.number().int().nonnegative(),
  statusCode: ProjectStatusCodeSchema,
  startDate: DateSchema,
  endDate: DateSchema.nullable(),
  researchLineId: z.number().int(),
  currencyCode: CurrencyCodeSchema,
  /** Null when the project has no funding. */
  fundingSourceId: z.number().int().nullable(),
  /** The whole membership. A write adds the new members and removes the absent ones. */
  memberIds: z.array(z.number().int()),
});

export const ProjectWriteSchema = ProjectWriteFieldsSchema.extend({
  translations: translationsOf(ProjectTranslationSchema),
});
export type ProjectWrite = z.infer<typeof ProjectWriteSchema>;

export const AdminProjectListQuerySchema = z.object({
  statusCode: ProjectStatusCodeSchema.optional(),
  q: z.string().optional(),
});

export const AdminProjectSchema = ProjectWriteFieldsSchema.extend({
  id: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  translations: translationsOf(z.object({ title: z.string(), description: z.string() })),
});
export type AdminProject = z.infer<typeof AdminProjectSchema>;

export const AdminProjectMemberListItemSchema = z.object({
  memberId: z.number(),
  name: z.string(),
  photoUrl: z.string().nullable(),
});

export const AdminProjectListItemSchema = ProjectWriteFieldsSchema.omit({ memberIds: true }).extend({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  members: z.array(AdminProjectMemberListItemSchema),
});

export type AdminProjectMemberListItem = z.infer<typeof AdminProjectMemberListItemSchema>;
export type AdminProjectListItem = z.infer<typeof AdminProjectListItemSchema>;
