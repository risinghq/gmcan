import { AdminUniversitiesApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found } from "../../lib/errors/app-error.js";
import { createUniversity, deleteUniversity, updateUniversity } from "../../services/university/commands.js";
import { getUniversityTranslations, listUniversityTranslations } from "../../services/university/queries.js";

export default routes(AdminUniversitiesApi, {
  list: async () => listUniversityTranslations(),
  get: async (_c, { params }) => found(await getUniversityTranslations(params.id)),
  create: async (_c, { body }) => ({ id: await createUniversity(body.translations) }),
  update: async (_c, { params, body }) => {
    await updateUniversity(params.id, body.translations);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteUniversity(params.id);
    return OK;
  },
});
