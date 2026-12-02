import { EmailApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { badRequest } from "../../../lib/errors/app-error.js";
import { institutionalAddress, type Mailer, resendMailer } from "../../../lib/mail.js";
import { OK } from "../../../lib/respond.js";
import { applicationMail } from "../../../services/application-mail.js";
import {
  findMemberByResetToken,
  resetPasswordWithToken,
  sendPasswordReset,
} from "../../../services/password-reset.service.js";

export function emailRoutes(mailer: Mailer = resendMailer) {
  return routes(EmailApi, {
    contact: async (_c, { body }) => {
      await mailer.send(applicationMail(body, institutionalAddress()));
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
      if (!(await findMemberByResetToken(body.token))) throw badRequest("Invalid or expired token");
      return OK;
    },

    confirmReset: async (_c, { body }) => {
      if (!(await resetPasswordWithToken(body.token, body.newPassword))) throw badRequest("Invalid or expired token");
      return OK;
    },
  });
}
