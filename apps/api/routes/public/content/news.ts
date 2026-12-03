import { PublicNewsApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { found } from "../../../lib/errors/app-error.js";
import { getPublicNewsDetail, listPublicNews } from "../../../services/news/queries.js";

export default routes(PublicNewsApi, {
  list: async (c, { query }) => listPublicNews(c.get("locale"), query),
  get: async (c, { params }) => found(await getPublicNewsDetail(params.slug, c.get("locale"))),
});
