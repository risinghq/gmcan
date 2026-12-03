import { AdminMembersApi } from "@gmcan/contracts/api";
import { getCookie } from "hono/cookie";

import { routes } from "../../lib/bind.js";
import { found, notFound } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { createMember, deleteMember, updateMember, updatePassword } from "../../services/member/commands.js";
import {
  getAdminMember,
  getMemberPublishability,
  listAdminMembers,
  memberExists,
  searchAuthorPool,
  verifyEmailExists,
} from "../../services/member/queries.js";

export default routes(AdminMembersApi, {
  list: async (c, { query }) => listAdminMembers(c.get("locale"), query),
  get: async (_c, { params }) => found(await getAdminMember(params.id)),
  create: async (c, { body, file }) => ({ id: await createMember(body, file && { file, actorId: c.get("memberId") }) }),
  update: async (c, { params, body, file }) => {
    if (!(await memberExists(params.id))) throw notFound();
    await updateMember(params.id, body, file && { file, actorId: c.get("memberId") });
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteMember(params.id);
    return OK;
  },
  emailExists: async (_c, { query }) => ({ exists: !!(await verifyEmailExists(query.email)) }),
  searchAuthors: async (_c, { query }) => searchAuthorPool(query.q),
  publishability: async (_c, { params }) => getMemberPublishability(params.id),
  setPassword: async (c, { params, body }) => {
    if (!(await memberExists(params.id))) throw notFound();
    // An administrator changing their own password keeps the session that did it.
    const keep = params.id === c.get("memberId") ? getCookie(c, "sid") : undefined;
    await updatePassword(params.id, body.password, keep);
    return OK;
  },
});
