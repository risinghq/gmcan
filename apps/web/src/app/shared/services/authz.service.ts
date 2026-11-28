import { Injectable, signal } from "@angular/core";
import type { Permission } from "@gmcan/contracts/admin";

@Injectable({ providedIn: "root" })
export class AuthzService {
  private readonly capabilities = signal<ReadonlySet<Permission>>(new Set());

  setCapabilities(capabilities: Permission[]): void {
    this.capabilities.set(new Set(capabilities));
  }

  /** Reads a signal, so a computed or template that calls it updates when the session changes. */
  can(permission: Permission): boolean {
    return this.capabilities().has(permission);
  }
}
