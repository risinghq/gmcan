import { AdminAssetsApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { deleteCurrentAsset, putAsset } from "../../services/assets/service.js";

export default routes(AdminAssetsApi, {
  upload: async (c, { body, file }) => {
    await putAsset({ ...body, file, actorId: c.get("memberId") });
    return OK;
  },
  remove: async (c, { body }) => {
    await deleteCurrentAsset({ ...body, actorId: c.get("memberId") });
    return OK;
  },
});
