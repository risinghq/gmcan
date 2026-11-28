import { z } from "zod";

import { CurrencyCodeSchema, FundingSourceCodeSchema, ProjectStatusCodeSchema } from "../public/common.js";
import { type Translations, translationsOf } from "./content.js";

export const ProjectTranslationSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
});
export type ProjectTranslation = z.infer<typeof ProjectTranslationSchema>;

export const ProjectWriteFieldsSchema = z.object({
  code: z.string().trim().min(1),
  fundedAmountMinor: z.number().int().nonnegative(),
  statusCode: ProjectStatusCodeSchema,
  /** `YYYY-MM-DD` dates. */
  startDate: z.string(),
  endDate: z.string().nullable(),
  researchLineId: z.number().int(),
  currencyCode: CurrencyCodeSchema,
  fundingSourceCode: FundingSourceCodeSchema,
  /** The whole membership. A write adds the new members and removes the absent ones. */
  memberIds: z.array(z.number().int()),
});

export interface ProjectWrite extends z.infer<typeof ProjectWriteFieldsSchema> {
  translations: Translations<ProjectTranslation>;
}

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
  photoAlt: z.string(),
});

export const AdminProjectListItemSchema = ProjectWriteFieldsSchema.omit({ memberIds: true }).extend({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  startDateLabel: z.string(),
  members: z.array(AdminProjectMemberListItemSchema),
});

export type AdminProjectMemberListItem = z.infer<typeof AdminProjectMemberListItemSchema>;
export type AdminProjectListItem = z.infer<typeof AdminProjectListItemSchema>;
