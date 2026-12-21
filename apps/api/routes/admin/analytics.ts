import { AdminAnalyticsApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { readAnalytics, saveAnalytics } from "../../services/analytics.js";

export default routes(AdminAnalyticsApi, {
  get: async () => readAnalytics(),
  update: async (_c, { body }) => {
    await saveAnalytics(body);
    return OK;
  },
});
