import { PublicSearchApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { globalSearch } from "../../../services/search.js";

export default routes(PublicSearchApi, {
  get: async (c, { query: { q, types } }) => {
    const requested = new Set(types.split(",").map((type) => type.trim()));
    return globalSearch(q.trim(), requested, c.get("locale"));
  },
});
