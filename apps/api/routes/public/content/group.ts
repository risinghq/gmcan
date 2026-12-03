import { PublicGroupApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { found } from "../../../lib/errors/app-error.js";
import {
  listAboutLocalized,
  listEquipment,
  listGroupsLocalized,
  listSoftwareLocalized,
} from "../../../services/group/queries.js";

export default routes(PublicGroupApi, {
  get: async (c) => found((await listGroupsLocalized(c.get("locale")))[0]),
  about: async (c, { params }) => listAboutLocalized(params.id, c.get("locale")),
  software: async (c, { params }) => listSoftwareLocalized(c.get("locale"), params.groupId),
  equipment: async (_c, { params }) => listEquipment(params.groupId),
});
