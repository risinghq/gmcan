import { AdminPublicationsApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { found } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { createPublication, deletePublication, updatePublication } from "../../services/publication/commands.js";
import { getAdminPublication, listAdminPublications } from "../../services/publication/queries.js";

export default routes(AdminPublicationsApi, {
  list: async (c, { query }) => listAdminPublications(query, c.get("locale")),
  get: async (_c, { params }) => found(await getAdminPublication(params.id)),
  create: async (c, { body, file }) => ({
    id: await createPublication(body, file && { file, actorId: c.get("memberId") }),
  }),
  update: async (c, { params, body, file }) => {
    await updatePublication(params.id, body, file && { file, actorId: c.get("memberId") });
    return OK;
  },
  remove: async (_c, { params }) => {
    await deletePublication(params.id);
    return OK;
  },
});
