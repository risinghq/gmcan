import * as z from "zod";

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
  "analytics.write",
  "email.read",
  "email.write",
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

/** The options that start a WebAuthn ceremony, and the id the browser sends back with its answer. */
export const PasskeyOptionsSchema = z.object({
  challengeId: z.string(),
  options: z.looseObject({ challenge: z.string() }),
});

/** The browser's answer to a ceremony. The WebAuthn verifier checks its shape. */
export const PasskeyAnswerSchema = z.object({
  challengeId: z.string().min(1),
  credential: z.looseObject({ id: z.string().min(1) }),
});

export const PasskeySchema = z.object({ id: z.string(), createdAt: z.string(), lastUsedAt: z.string().nullable() });
export const PasskeyIdParamSchema = z.object({ id: z.string().min(1) });

export type Permission = z.infer<typeof PermissionSchema>;
export type Account = z.infer<typeof AccountSchema>;
export type PasskeyOptions = z.infer<typeof PasskeyOptionsSchema>;
export type PasskeyAnswer = z.infer<typeof PasskeyAnswerSchema>;
export type Passkey = z.infer<typeof PasskeySchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
