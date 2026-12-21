import { AdminOwnPublicationsApi } from "@gmcan/contracts/api";

import { assertOwnCreate, assertOwnRead, assertOwnUpdate } from "../../authz/own-publication.js";
import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found } from "../../lib/errors/app-error.js";
import { createPublication, updatePublication } from "../../services/publication/commands.js";
import { getAdminPublication } from "../../services/publication/queries.js";

export default routes(AdminOwnPublicationsApi, {
  get: async (c, { params }) => {
    const stored = found(await getAdminPublication(params.id));
    assertOwnRead(stored, c.get("memberId"));
    return stored;
  },
  create: async (c, { body, file }) => {
    const memberId = c.get("memberId");
    assertOwnCreate(body, memberId);
    return { id: await createPublication(body, file && { file, actorId: memberId }) };
  },
  update: async (c, { params, body, file }) => {
    const memberId = c.get("memberId");
    assertOwnUpdate(found(await getAdminPublication(params.id)), body, memberId);
    await updatePublication(params.id, body, file && { file, actorId: memberId });
    return OK;
  },
});
