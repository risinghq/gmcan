import { AdminJournalsApi, AdminUniversitiesApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { found } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import {
  createJournal,
  createUniversity,
  deleteJournal,
  deleteUniversity,
  getJournal,
  getUniversityTranslations,
  listJournals,
  listUniversityTranslations,
  updateJournal,
  updateUniversity,
} from "../../services/ref.service.js";

export const AdminJournalsRoutes = routes(AdminJournalsApi, {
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

export const AdminUniversitiesRoutes = routes(AdminUniversitiesApi, {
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
