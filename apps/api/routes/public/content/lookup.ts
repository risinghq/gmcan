import { PublicLookupApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { getLookupData } from "../../../services/lookup/queries.js";

export default routes(PublicLookupApi, {
  get: (c) => getLookupData(c.get("locale")),
});
