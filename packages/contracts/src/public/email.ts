import { z } from "zod";

import { PasswordSchema } from "./common.js";

export const APPLICANT_PROFILES = ["student", "researcher", "organization"] as const;

export const ContactRequestSchema = z.object({
  profile: z.enum(APPLICANT_PROFILES),
  name: z.string().trim().min(1),
  email: z.email(),
  phone: z.string().trim().nullable(),
  affiliation: z.string().trim().min(1),
  researchLine: z.string().trim().min(1).nullable(),
  message: z.string().trim().min(1),
});
export const PasswordResetRequestSchema = z.object({ email: z.email() });
export const PasswordResetTokenSchema = z.object({ token: z.string().min(1) });
export const PasswordResetConfirmSchema = PasswordResetTokenSchema.extend({ newPassword: PasswordSchema });

export type ApplicantProfile = (typeof APPLICANT_PROFILES)[number];
export type ContactRequest = z.infer<typeof ContactRequestSchema>;
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;
