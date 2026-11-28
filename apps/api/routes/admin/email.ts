import { PasswordSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { z } from "zod";

import { notFound } from "../../lib/errors/app-error.js";
import { ok } from "../../lib/respond.js";
import { validate } from "../../lib/validate.js";
import { requirePermission } from "../../middleware/authz.js";
import { updatePassword } from "../../services/member/commands.js";
import { verifyEmailExists } from "../../services/member/queries.js";

const router = new Hono();
router.use("*", requirePermission("content.write"));

router.put(
  "/member-password",
  validate("json", z.object({ email: z.email(), password: PasswordSchema })),
  async (c) => {
    const { email, password } = c.req.valid("json");
    const target = await verifyEmailExists(email);
    if (!target) throw notFound();
    // An administrator changing their own password keeps the session that did it.
    await updatePassword(target.id, password, target.id === c.get("memberId") ? getCookie(c, "sid") : undefined);
    return ok(c);
  },
);

export default router;
