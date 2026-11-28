import { z } from "zod";

import { PasswordSchema } from "./common.js";

export const ContactRequestSchema = z.object({
  name: z.string().min(1),
  reason: z.string().min(1),
  email: z.email(),
  phone: z.string().min(1),
});
export const PasswordResetRequestSchema = z.object({ email: z.email() });
export const PasswordResetTokenSchema = z.object({ token: z.string().min(1) });
export const PasswordResetConfirmSchema = PasswordResetTokenSchema.extend({ newPassword: PasswordSchema });

export type ContactRequest = z.infer<typeof ContactRequestSchema>;
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;
