import { ContentVersionApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { readContentVersion } from "../../../services/content-version.service.js";

export default routes(ContentVersionApi, {
  get: async (c) => {
    c.header("Cache-Control", "no-store");
    return { version: await readContentVersion() };
  },
});
