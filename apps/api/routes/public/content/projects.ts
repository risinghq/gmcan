import { PublicProjectsApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { listProjectsLocalized } from "../../../services/project/queries.js";

export default routes(PublicProjectsApi, {
  list: async (c, { query }) => listProjectsLocalized(c.get("locale"), query.statusCode),
});
