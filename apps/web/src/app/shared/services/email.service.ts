import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { OkStatus } from "@gmcan/contracts/public";
import { Observable } from "rxjs";

import { GLOBAL } from "./global";

export interface MembershipApplication {
  name: string;
  reason: string;
  email: string;
  phone: string;
}

@Injectable({ providedIn: "root" })
export class EmailService {
  private http = inject(HttpClient);

  sendMembershipApplication(application: MembershipApplication): Observable<OkStatus> {
    return this.http.post<OkStatus>(GLOBAL.api("email/contact"), application);
  }

  /** Every address gets the same answer. The link reaches the member by email only. */
  requestPasswordReset(email: string): Observable<OkStatus> {
    return this.http.post<OkStatus>(GLOBAL.api("email/password-reset/request"), { email });
  }

  /** Return 400 when the token is unknown or expired. */
  verifyResetToken(token: string): Observable<OkStatus> {
    return this.http.post<OkStatus>(GLOBAL.api("email/password-reset/verify"), { token });
  }

  resetPassword(token: string, newPassword: string): Observable<OkStatus> {
    return this.http.post<OkStatus>(GLOBAL.api("email/password-reset/confirm"), { token, newPassword });
  }
}
