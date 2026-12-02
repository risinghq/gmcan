import { PublicSitemapApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { listSitemapEntries } from "../../../services/sitemap.js";

export default routes(PublicSitemapApi, { get: async () => listSitemapEntries() });
