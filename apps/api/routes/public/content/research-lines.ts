import { PublicResearchLinesApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { found } from "../../../lib/errors/app-error.js";
import { getResearchLineLocalized, listPublicResearchLines } from "../../../services/group/queries.js";

export default routes(PublicResearchLinesApi, {
  list: async (c) => listPublicResearchLines(c.get("locale")),
  get: async (c, { params }) => found(await getResearchLineLocalized(params.id, c.get("locale"))),
});
