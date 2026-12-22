import * as z from "zod";

import { MemberTypeCodeSchema, PrefixCodeSchema, RoleCodeSchema } from "./common.js";
import { PublicProjectSchema } from "./project.js";
import { PublicPublicationWithAuthorsSchema } from "./publication.js";

export const PublicMemberSchema = z.object({
  id: z.number(),
  slug: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  maternalName: z.string().nullable(),
  bio: z.string(),
  photoUrl: z.string().nullable(),
  roleCode: RoleCodeSchema,
  memberTypeCode: MemberTypeCodeSchema,
  prefixCode: PrefixCodeSchema.nullable(),
  former: z.boolean(),
});

export const PublicMemberProfileSchema = z.object({
  member: PublicMemberSchema,
  projects: z.array(PublicProjectSchema),
  publications: z.array(PublicPublicationWithAuthorsSchema),
});

export type PublicMember = z.infer<typeof PublicMemberSchema>;
export type PublicMemberProfile = z.infer<typeof PublicMemberProfileSchema>;
