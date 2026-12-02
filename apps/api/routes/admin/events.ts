import { AdminEventsApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { found } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { createEvent, deleteEvent, updateEvent } from "../../services/event/commands.js";
import { getEventTranslations, listAdminEvents } from "../../services/event/queries.js";

export default routes(AdminEventsApi, {
  list: async (c) => listAdminEvents(c.get("locale")),
  get: async (_c, { params }) => found(await getEventTranslations(params.id)),
  create: async (_c, { body }) => ({ id: await createEvent(body.translations) }),
  update: async (_c, { params, body }) => {
    await updateEvent(params.id, body.translations);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteEvent(params.id);
    return OK;
  },
});
