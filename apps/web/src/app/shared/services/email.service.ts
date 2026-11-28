import { Injectable, inject } from "@angular/core";
import { EmailApi } from "@gmcan/contracts/routes";

import { ApiClient } from "./api-client";

export interface MembershipApplication {
  name: string;
  reason: string;
  email: string;
  phone: string;
}

@Injectable({ providedIn: "root" })
export class EmailService {
  private api = inject(ApiClient);

  sendMembershipApplication(body: MembershipApplication) {
    return this.api.call(EmailApi.endpoints.contact, { body });
  }

  /** Every address gets the same answer. The link reaches the member by email only. */
  requestPasswordReset(email: string) {
    return this.api.call(EmailApi.endpoints.requestReset, { body: { email } });
  }

  /** Return 400 when the token is unknown or expired. */
  verifyResetToken(token: string) {
    return this.api.call(EmailApi.endpoints.verifyReset, { body: { token } });
  }

  resetPassword(token: string, newPassword: string) {
    return this.api.call(EmailApi.endpoints.confirmReset, { body: { token, newPassword } });
  }
}
