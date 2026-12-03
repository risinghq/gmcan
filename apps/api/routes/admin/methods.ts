import { AdminMethodsApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found } from "../../lib/errors/app-error.js";
import { createMethod, deleteMethod, updateMethod } from "../../services/research/commands.js";
import { getMethod, listMethods, toAdminMethodViews } from "../../services/research/queries.js";

export default routes(AdminMethodsApi, {
  list: async () => toAdminMethodViews(await listMethods()),
  get: async (_c, { params }) => found((await toAdminMethodViews([found(await getMethod(params.id))]))[0]),
  create: async (c, { body, file }) => ({ id: await createMethod(body, file && { file, actorId: c.get("memberId") }) }),
  update: async (c, { params, body, file }) => {
    await updateMethod(params.id, body, file && { file, actorId: c.get("memberId") });
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteMethod(params.id);
    return OK;
  },
});
