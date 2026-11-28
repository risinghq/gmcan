import { HttpClient } from "@angular/common/http";
import { Injectable, inject, signal } from "@angular/core";
import type { Account, LoginResponse } from "@gmcan/contracts/admin";
import type { OkStatus } from "@gmcan/contracts/public";
import { Observable, of, tap } from "rxjs";
import { catchError } from "rxjs/operators";

import { AuthzService } from "./authz.service";
import { GLOBAL } from "./global";

@Injectable({ providedIn: "root" })
export class AuthService {
  private http = inject(HttpClient);
  private authz = inject(AuthzService);
  private readonly current = signal<Account | null>(null);
  /** The signed-in member as the last login or `account/me` read returned them. */
  readonly user = this.current.asReadonly();

  login(credentials: { email: string; password: string }): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(GLOBAL.admin("auth/login"), credentials).pipe(
      tap(({ user }) => {
        this.current.set(user);
        this.authz.setCapabilities(user.capabilities);
      }),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(GLOBAL.admin("auth/logout"), {}).pipe(tap(() => this.clearSessionState()));
  }

  fetchCurrentUser(): Observable<Account> {
    return this.http.get<Account>(GLOBAL.admin("account/me")).pipe(
      tap((user) => {
        this.current.set(user);
        this.authz.setCapabilities(user.capabilities);
      }),
    );
  }

  updateMyPassword(params: { newPassword: string }): Observable<OkStatus> {
    return this.http.put<OkStatus>(GLOBAL.admin("account/password"), {
      password: params.newPassword,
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
}
