import { AdminAccountApi } from "@gmcan/contracts/api";
import { getCookie } from "hono/cookie";

import { routes } from "../../lib/bind.js";
import { found } from "../../lib/errors/app-error.js";
import { OK } from "../../lib/respond.js";
import { getAccountView } from "../../services/account.service.js";
import { putAsset } from "../../services/assets/service.js";
import { updateMemberProfile, updatePassword } from "../../services/member/commands.js";
import { getAdminMember, getMemberPublishability } from "../../services/member/queries.js";

export default routes(AdminAccountApi, {
  me: async (c) => found(await getAccountView(c.get("memberId"))),
  profile: async (c) => found(await getAdminMember(c.get("memberId"))),
  publishability: async (c) => getMemberPublishability(c.get("memberId")),
  updateProfile: async (c, { body }) => {
    await updateMemberProfile(c.get("memberId"), body);
    return OK;
  },
  uploadPhoto: async (c, { file }) => {
    const memberId = c.get("memberId");
    await putAsset({ ownerType: "member", ownerId: memberId, slot: "photo", file, actorId: memberId });
    return OK;
  },
  changePassword: async (c, { body }) => {
    await updatePassword(c.get("memberId"), body.password, getCookie(c, "sid"));
    return OK;
  },
});
