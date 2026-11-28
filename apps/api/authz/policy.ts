import { permissionsForRole } from "./permissions.js";
import type { Actor, Permission } from "./types.js";

/** Every signed-in member may read and change their own account, whatever their role. */
const SELF: ReadonlySet<Permission> = new Set(["account.self.read", "account.self.write"]);

export function can(actor: Actor | null | undefined, permission: Permission): boolean {
  if (!actor) return false;
  return SELF.has(permission) || permissionsForRole(actor.role).has(permission);
}

/** Every permission `can()` grants the actor. */
export function capabilitiesForActor(actor: Actor): Permission[] {
  return [...new Set([...permissionsForRole(actor.role), ...SELF])];
}
