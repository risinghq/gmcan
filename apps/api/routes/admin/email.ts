import { AdminEmailApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { readEmailSettings, saveEmailSettings } from "../../services/email-settings.js";

export default routes(AdminEmailApi, {
  get: async () => readEmailSettings(),
  update: async (_c, { body }) => {
    await saveEmailSettings(body);
    return OK;
  },
});
