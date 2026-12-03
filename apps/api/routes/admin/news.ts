import { AdminNewsApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { notFound } from "../../lib/errors/app-error.js";
import { createNews, deleteNews, updateNews } from "../../services/news/commands.js";
import { getNewsItem, listAdminNews, toAdminNewsView } from "../../services/news/queries.js";

export default routes(AdminNewsApi, {
  list: async (c, { query }) => listAdminNews(c.get("locale"), query),
  get: async (_c, { params }) => {
    const row = await getNewsItem(params.id);
    if (!row) throw notFound();
    return toAdminNewsView(row);
  },
  create: async (c, { body, file }) => ({ id: await createNews(body, file && { file, actorId: c.get("memberId") }) }),
  update: async (c, { params, body, file }) => {
    await updateNews(params.id, body, file && { file, actorId: c.get("memberId") });
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteNews(params.id);
    return OK;
  },
});
