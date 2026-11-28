import { EmailApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { badRequest } from "../../../lib/errors/app-error.js";
import { escapeHtml } from "../../../lib/html.js";
import { institutionalAddress, type Mailer, resendMailer } from "../../../lib/mail.js";
import { OK } from "../../../lib/respond.js";
import {
  findMemberByResetToken,
  resetPasswordWithToken,
  sendPasswordReset,
} from "../../../services/password-reset.service.js";

export function emailRoutes(mailer: Mailer = resendMailer) {
  return routes(EmailApi, {
    contact: async (_c, { body: { name, reason, email, phone } }) => {
      await mailer.send({
        to: [institutionalAddress()],
        subject: `GMCAN Membership Request - ${name.replace(/[\r\n]+/g, " ")}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Membership Request</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Motivation:</strong></p>
        <div style="background-color: white; padding: 15px; border-left: 4px solid #007bff;">${escapeHtml(reason)}</div>
        <p><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
        <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      </div>
    `,
      });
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
