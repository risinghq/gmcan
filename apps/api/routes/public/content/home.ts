import { PublicHomeApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { getHome } from "../../../services/home.js";

export default routes(PublicHomeApi, { get: async (c) => getHome(c.get("locale")) });
