import { AdminNewsApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { notFound } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { createNews, deleteNews, updateNews } from "../../services/news/commands.js";
import { getNewsItem, listAdminNews, toAdminNewsView } from "../../services/news/queries.js";

export default routes(AdminNewsApi, {
  list: async (c, { query }) => listAdminNews(c.get("locale"), query),
  get: async (_c, { params }) => {
    const row = await getNewsItem(params.id);
    if (!row) throw notFound();
    return toAdminNewsView(row);
  },
  create: async (_c, { body }) => ({ id: await createNews(body) }),
  update: async (_c, { params, body }) => {
    await updateNews(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteNews(params.id);
    return OK;
  },
});
