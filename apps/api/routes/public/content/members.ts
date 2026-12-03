import { PublicMembersApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { found } from "../../../lib/errors/app-error.js";
import { getMemberProfileLocalized, listMembersLocalized } from "../../../services/member/queries.js";

export default routes(PublicMembersApi, {
  list: async (c) => listMembersLocalized(c.get("locale")),
  get: async (c, { params }) => found(await getMemberProfileLocalized(params.slug, c.get("locale"))),
});
