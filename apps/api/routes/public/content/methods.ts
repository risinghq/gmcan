import { PublicMethodsApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { found } from "../../../lib/errors/app-error.js";
import { getMethodLocalized, listPublicMethods } from "../../../services/group/queries.js";

export default routes(PublicMethodsApi, {
  list: async (c) => listPublicMethods(c.get("locale")),
  get: async (c, { params }) => found(await getMethodLocalized(params.id, c.get("locale"))),
});
