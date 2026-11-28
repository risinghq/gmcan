import { PublicResearchApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { getPublicResearch } from "../../../services/research/read-model.js";

export default routes(PublicResearchApi, { get: async (c) => getPublicResearch(c.get("locale")) });
