import { AdminDashboardApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { getDashboardSummary } from "../../services/dashboard.service.js";

export default routes(AdminDashboardApi, {
  summary: async (c) => getDashboardSummary(c.get("locale")),
});
