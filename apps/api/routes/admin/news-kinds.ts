import { AdminNewsKindsApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found } from "../../lib/errors/app-error.js";
import { createNewsKind, deleteNewsKind, updateNewsKind } from "../../services/news-kind/commands.js";
import { getNewsKind, newsKindsQuery } from "../../services/news-kind/queries.js";

export default routes(AdminNewsKindsApi, {
  list: async (c) => newsKindsQuery(c.get("locale")).execute(),
  get: async (_c, { params }) => found(await getNewsKind(params.id)),
  create: async (_c, { body }) => ({ id: await createNewsKind(body.translations) }),
  update: async (_c, { params, body }) => {
    await updateNewsKind(params.id, body.translations);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteNewsKind(params.id);
    return OK;
  },
});
