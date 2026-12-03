import { AdminDashboardApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { getDashboardSummary } from "../../services/dashboard.js";

export default routes(AdminDashboardApi, {
  summary: async (c) => getDashboardSummary(c.get("locale")),
});
