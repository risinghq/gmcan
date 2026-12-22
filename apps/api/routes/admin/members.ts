import { AdminMembersApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { forbidden, found, notFound } from "../../lib/errors/app-error.js";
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
  remove: async (c, { params }) => {
    if (params.id === c.get("memberId")) throw forbidden("You cannot delete your own account");
    await deleteMember(params.id);
    return OK;
  },
  emailExists: async (_c, { query }) => ({ exists: !!(await verifyEmailExists(query.email)) }),
  searchAuthors: async (_c, { query }) => searchAuthorPool(query.q),
  publishability: async (_c, { params }) => getMemberPublishability(params.id),
  setPassword: async (c, { params, body }) => {
    if (params.id === c.get("memberId")) throw forbidden("Change your own password with PUT /admin/account/password");
    if (!(await memberExists(params.id))) throw notFound();

    await updatePassword(params.id, body.password);
    return OK;
  },
});
