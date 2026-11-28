import { AdminMethodsApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { found } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { createMethod, deleteMethod, updateMethod } from "../../services/research/commands.js";
import { getMethod, listMethods, toAdminMethodViews } from "../../services/research/queries.js";

export default routes(AdminMethodsApi, {
  list: async () => toAdminMethodViews(await listMethods()),
  get: async (_c, { params }) => found((await toAdminMethodViews([found(await getMethod(params.id))]))[0]),
  create: async (_c, { body }) => ({ id: await createMethod(body) }),
  update: async (_c, { params, body }) => {
    await updateMethod(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteMethod(params.id);
    return OK;
  },
});
