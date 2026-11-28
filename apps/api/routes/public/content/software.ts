import { PublicSoftwareApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { listSoftwareLocalized } from "../../../services/group/queries.js";

export default routes(PublicSoftwareApi, { list: async (c) => listSoftwareLocalized(c.get("locale")) });
