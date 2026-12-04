import { Injectable, inject, signal } from "@angular/core";
import type { Account } from "@gmcan/contracts/admin";
import { AdminAccountApi, AdminAuthApi } from "@gmcan/contracts/routes";
import { firstValueFrom, Observable, of, tap } from "rxjs";
import { catchError } from "rxjs/operators";

import { ApiClient } from "./api-client";
import { Authenticator } from "./authenticator";
import { AuthzService } from "./authz.service";

@Injectable({ providedIn: "root" })
export class AuthService {
  private api = inject(ApiClient);
  private authz = inject(AuthzService);
  private authenticator = inject(Authenticator);
  private readonly current = signal<Account | null>(null);
  /** The signed-in member as the last login or `account/me` read returned them. */
  readonly user = this.current.asReadonly();

  login(credentials: { email: string; password: string }) {
    return this.api
      .call(AdminAuthApi.endpoints.login, { body: credentials })
      .pipe(tap(({ user }) => this.signIn(user)));
  }

  async loginWithPasskey(): Promise<void> {
    const { challengeId, options } = await firstValueFrom(this.api.call(AdminAuthApi.endpoints.passkeyOptions));
    const credential = await this.authenticator.get(options);
    const { user } = await firstValueFrom(
      this.api.call(AdminAuthApi.endpoints.passkeyLogin, { body: { challengeId, credential: { ...credential } } }),
    );
    this.signIn(user);
  }

  logout() {
    return this.api.call(AdminAuthApi.endpoints.logout).pipe(tap(() => this.clearSessionState()));
  }

  fetchCurrentUser() {
    return this.api.call(AdminAccountApi.endpoints.me).pipe(tap((user) => this.signIn(user)));
  }

  updateMyPassword(params: { currentPassword: string; newPassword: string }) {
    return this.api.call(AdminAccountApi.endpoints.changePassword, {
      body: { currentPassword: params.currentPassword, password: params.newPassword },
    });
  }

  tryRestoreSession(): Observable<Account | null> {
    const user = this.current();
    if (user) return of(user);
    return this.fetchCurrentUser().pipe(catchError(() => of(null)));
  }

  clearSessionState(): void {
    this.current.set(null);
    this.authz.setCapabilities([]);
  }

  private signIn(user: Account): void {
    this.current.set(user);
    this.authz.setCapabilities(user.capabilities);
  }
}
