import { AdminPublicationsApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { found } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { createPublication, deletePublication, updatePublication } from "../../services/publication/commands.js";
import { getAdminPublication, listAdminPublications } from "../../services/publication/queries.js";

export default routes(AdminPublicationsApi, {
  list: async (c, { query }) => listAdminPublications(query, c.get("locale")),
  get: async (_c, { params }) => found(await getAdminPublication(params.id)),
  create: async (_c, { body }) => ({ id: await createPublication(body) }),
  update: async (_c, { params, body }) => {
    await updatePublication(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deletePublication(params.id);
    return OK;
  },
});
