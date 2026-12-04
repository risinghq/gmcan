import { AdminAccountApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found, invalidRequest } from "../../lib/errors/app-error.js";
import { verifyPassword } from "../../lib/password.js";
import { getAccountView } from "../../services/account/queries.js";
import { putAsset } from "../../services/assets/service.js";
import { updateMemberProfile, updatePassword } from "../../services/member/commands.js";
import {
  getAccountMember,
  getAdminMember,
  getMemberPublishability,
  getPasswordHash,
} from "../../services/member/queries.js";
import { registrationOptions, verifyRegistration } from "../../services/passkey/ceremony.js";
import { saveChallenge, takeChallenge } from "../../services/passkey/challenge.js";
import { addPasskey, listPasskeys, passkeyIds, removePasskey } from "../../services/passkey/store.js";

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
    const memberId = c.get("memberId");
    const hash = found(await getPasswordHash(memberId));
    if (!(await verifyPassword(body.currentPassword, hash)))
      throw invalidRequest("The current password is wrong", [{ path: ["currentPassword"], message: "Wrong password" }]);

    await updatePassword(memberId, body.password, c.get("sessionId"));
    return OK;
  },
  passkeys: async (c) => listPasskeys(c.get("memberId")),
  passkeyOptions: async (c) => {
    const member = found(await getAccountMember(c.get("memberId")));
    const name = [member.firstName, member.lastName].join(" ");
    const options = await registrationOptions(
      { id: member.id, email: member.email, name },
      await passkeyIds(member.id),
    );
    return { challengeId: await saveChallenge(options.challenge, member.id), options: { ...options } };
  },
  addPasskey: async (c, { body: { challengeId, credential } }) => {
    const memberId = c.get("memberId");
    const challenge = await takeChallenge(challengeId, memberId);
    const passkey = challenge && (await verifyRegistration(credential, challenge));
    if (!passkey) throw invalidRequest("The passkey did not verify");

    await addPasskey(memberId, passkey);
    return OK;
  },
  removePasskey: async (c, { params }) => {
    await removePasskey(c.get("memberId"), params.id);
    return OK;
  },
});
