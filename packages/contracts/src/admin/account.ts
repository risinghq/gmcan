import { z } from "zod";

import { PrefixCodeSchema } from "../public/common.js";

export const PermissionSchema = z.enum([
  "news.read",
  "news.write",
  "members.read",
  "members.write",
  "projects.read",
  "projects.write",
  "publications.read",
  "publications.write",
  "content.read",
  "content.write",
  "refs.read",
  "refs.write",
  "analytics.read",
  "account.self.read",
  "account.self.write",
]);

/** The signed-in member as sign-in and `account/me` return them; the profile page reads `account/profile`. */
export const AccountSchema = z.object({
  id: z.number(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  maternalName: z.string().nullable(),
  prefixCode: PrefixCodeSchema.nullable(),
  photoUrl: z.string().nullable(),
  capabilities: z.array(PermissionSchema),
});

export const LoginRequestSchema = z.object({ email: z.email(), password: z.string().min(1) });
export const LoginResponseSchema = z.object({ user: AccountSchema });

export type Permission = z.infer<typeof PermissionSchema>;
export type Account = z.infer<typeof AccountSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
