import { PublicAnalyticsApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { readAnalytics } from "../../../services/analytics.js";

export default routes(PublicAnalyticsApi, { get: async () => readAnalytics() });
