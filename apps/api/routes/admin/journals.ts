import { AdminJournalsApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found } from "../../lib/errors/app-error.js";
import { createJournal, deleteJournal, updateJournal } from "../../services/journal/commands.js";
import { getJournal, listJournals } from "../../services/journal/queries.js";

export default routes(AdminJournalsApi, {
  list: async () => listJournals(),
  get: async (_c, { params }) => found(await getJournal(params.id)),
  create: async (_c, { body }) => ({ id: await createJournal(body) }),
  update: async (_c, { params, body }) => {
    await updateJournal(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteJournal(params.id);
    return OK;
  },
});
