import { PublicLookupApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "../../../lib/locales.js";
import { getLookupData } from "../../../services/lookup/queries.js";

export default routes(PublicLookupApi, {
  get: async (c) => ({
    ...(await getLookupData(c.get("locale"))),
    locales: { supported: [...SUPPORTED_LOCALES], default: DEFAULT_LOCALE },
  }),
});
