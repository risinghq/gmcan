import { AdminResearchLinesApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { found } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { createResearchLine, deleteResearchLine, updateResearchLine } from "../../services/research/commands.js";
import { getResearchLine, listResearchLines, toAdminResearchLineViews } from "../../services/research/queries.js";

export default routes(AdminResearchLinesApi, {
  list: async () => toAdminResearchLineViews(await listResearchLines()),
  get: async (_c, { params }) => found((await toAdminResearchLineViews([found(await getResearchLine(params.id))]))[0]),
  create: async (c, { body, file }) => ({
    id: await createResearchLine(body, file && { file, actorId: c.get("memberId") }),
  }),
  update: async (c, { params, body, file }) => {
    await updateResearchLine(params.id, body, file && { file, actorId: c.get("memberId") });
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteResearchLine(params.id);
    return OK;
  },
});
