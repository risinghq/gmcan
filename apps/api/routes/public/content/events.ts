import { PublicEventsApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { found } from "../../../lib/errors/app-error.js";
import { getEventLocalized, listEventsLocalized } from "../../../services/event/queries.js";

export default routes(PublicEventsApi, {
  list: async (c) => listEventsLocalized(c.get("locale")),
  get: async (c, { params }) => found(await getEventLocalized(params.id, c.get("locale"))),
});
