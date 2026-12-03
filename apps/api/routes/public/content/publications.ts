import { PublicPublicationsApi } from "@gmcan/contracts/api";

import { routes } from "../../../http/bind.js";
import { found } from "../../../lib/errors/app-error.js";
import { getPublication, listPublications } from "../../../services/publication/queries.js";

export default routes(PublicPublicationsApi, {
  list: async (c, { query: { kindCode, event, journal, university } }) =>
    listPublications(c.get("locale"), { kindCode, eventId: event, journalId: journal, universityId: university }),
  get: async (c, { params }) => found(await getPublication(params.id, c.get("locale"))),
});
