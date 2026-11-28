import type { Context, MiddlewareHandler, Next } from "hono";

import { roleByCode } from "../authz/permissions.js";
import { can } from "../authz/policy.js";
import type { Actor, Permission } from "../authz/types.js";
import { forbidden, unauthorized } from "../lib/errors/app-error.js";
import { getAccountMember } from "../services/member/queries.js";
import { AUTH_EXEMPT_PATHS } from "./auth-exempt.js";

declare module "hono" {
  interface ContextVariableMap {
    actor: Actor;
  }
}

function logDenial(c: Context, permission: Permission, reason: string): void {
  const actor = c.get("actor");
  console.warn(
    JSON.stringify({
      type: "authz_denied",
      actorId: actor?.id ?? null,
      role: actor?.role ?? null,
      path: c.req.path,
      method: c.req.method,
      permission,
      reason,
    }),
  );
}

export const loadActor: MiddlewareHandler = async (c: Context, next: Next) => {
  if (AUTH_EXEMPT_PATHS.has(c.req.path)) return next();

  const memberId = c.get("memberId");
  if (!memberId) throw unauthorized();

  const member = await getAccountMember(memberId);
  if (!member) throw unauthorized();

  const role = roleByCode[member.roleCode];
  if (!role) throw forbidden();

  c.set("actor", {
    id: member.id,
    roleCode: member.roleCode,
    role,
    isActive: member.isActive,
  });

  await next();
};

export function requirePermission(permission: Permission): MiddlewareHandler {
  return async (c, next) => {
    const actor = c.get("actor");
    if (!can(actor, permission)) {
      logDenial(c, permission, "missing_permission");
      throw forbidden();
    }
    await next();
  };
}
