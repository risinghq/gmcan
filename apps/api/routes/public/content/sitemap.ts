import { PublicSitemapApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { listSitemapEntries } from "../../../services/sitemap.service.js";

export default routes(PublicSitemapApi, { get: async () => listSitemapEntries() });
