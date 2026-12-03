import { AdminProjectsApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found } from "../../lib/errors/app-error.js";
import { createProject, deleteProject, updateProject } from "../../services/project/commands.js";
import { getAdminProject, listAdminProjects } from "../../services/project/queries.js";

export default routes(AdminProjectsApi, {
  list: async (c, { query }) => listAdminProjects(c.get("locale"), query.statusCode, query.q),
  get: async (_c, { params }) => found(await getAdminProject(params.id)),
  create: async (_c, { body }) => ({ id: await createProject(body) }),
  update: async (_c, { params, body }) => {
    await updateProject(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteProject(params.id);
    return OK;
  },
});
