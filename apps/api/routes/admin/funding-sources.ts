import { AdminFundingSourcesApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found } from "../../lib/errors/app-error.js";
import {
  createFundingSource,
  deleteFundingSource,
  updateFundingSource,
} from "../../services/funding-source/commands.js";
import { getFundingSource, listFundingSources } from "../../services/funding-source/queries.js";

export default routes(AdminFundingSourcesApi, {
  list: async () => listFundingSources(),
  get: async (_c, { params }) => found(await getFundingSource(params.id)),
  create: async (_c, { body }) => ({ id: await createFundingSource(body) }),
  update: async (_c, { params, body }) => {
    await updateFundingSource(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteFundingSource(params.id);
    return OK;
  },
});
