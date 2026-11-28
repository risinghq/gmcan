import { PublicEquipmentApi } from "@gmcan/contracts/api";

import { routes } from "../../../lib/bind.js";
import { listEquipment } from "../../../services/group/queries.js";

export default routes(PublicEquipmentApi, { list: async () => listEquipment() });
