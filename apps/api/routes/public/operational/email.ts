import { EmailApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { OK } from "../../../http/respond.js";
import { invalidRequest } from "../../../lib/errors/app-error.js";
import {
  findMemberByResetToken,
  resetPasswordWithToken,
  sendPasswordReset,
} from "../../../services/account/password-reset.js";
import { applicationMail } from "../../../services/application-mail.js";
import { readEmailSettings } from "../../../services/email-settings.js";
import { mailNotConfigured, type Mailer, resendMailer } from "../../../services/mail.js";

export function emailRoutes(mailer: Mailer = resendMailer) {
  return routes(EmailApi, {
    contact: async (_c, { body }) => {
      const { applicationRecipient } = await readEmailSettings();
      if (!applicationRecipient) throw mailNotConfigured();
      await mailer.send(applicationMail(body, applicationRecipient));
      return OK;
    },

    // The token reaches the member only by email. Lookup and delivery run after
    // the response, so registered and unknown addresses receive the same response.
    requestReset: async (c, { body }) => {
      // Check configuration before lookup so an error cannot reveal registered addresses.
      mailer.assertConfigured();
      c.executionCtx.waitUntil(sendPasswordReset(body.email, (mail) => mailer.send(mail)));
      return OK;
    },

    verifyReset: async (_c, { body }) => {
      if (!(await findMemberByResetToken(body.token))) throw invalidRequest("Invalid or expired token");
      return OK;
    },

    confirmReset: async (_c, { body }) => {
      if (!(await resetPasswordWithToken(body.token, body.newPassword)))
        throw invalidRequest("Invalid or expired token");
      return OK;
    },
  });
}
