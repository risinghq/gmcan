import { DashboardSummarySchema } from "@gmcan/contracts/admin";
import { Hono } from "hono";

import { respond } from "../../lib/respond.js";
import { requirePermission } from "../../middleware/authz.js";
import { getDashboardSummary } from "../../services/dashboard.service.js";

const router = new Hono();

router.get("/summary", requirePermission("analytics.read"), async (c) => {
  const locale = c.get("locale");
  return respond(c, DashboardSummarySchema, await getDashboardSummary(locale));
});

export default router;
