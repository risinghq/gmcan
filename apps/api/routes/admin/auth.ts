import { AdminAuthApi } from "@gmcan/contracts/api";
import type { Context } from "hono";

import { routes } from "../../http/bind.js";
import { unauthorized } from "../../lib/errors/app-error.js";
import { verifyPassword } from "../../lib/password.js";
import { endSession, startSession } from "../../middleware/session.js";
import { getAccountView } from "../../services/account/queries.js";
import { getAccountMember, getMemberByEmail } from "../../services/member/queries.js";
import { authenticationOptions, verifyAuthentication } from "../../services/passkey/ceremony.js";
import { saveChallenge, takeChallenge } from "../../services/passkey/challenge.js";
import { findPasskey, markPasskeyUsed } from "../../services/passkey/store.js";

async function signIn(c: Context, memberId: number) {
  await startSession(c, memberId);
  const user = await getAccountView(memberId);
  if (!user) throw unauthorized("Invalid credentials");
  return { user };
}

export default routes(AdminAuthApi, {
  login: async (c, { body: { email, password } }) => {
    const member = await getMemberByEmail(email);
    if (!member || member.isActive !== 1) throw unauthorized("Invalid credentials");
    if (!(await verifyPassword(password, member.passwordHash))) throw unauthorized("Invalid credentials");
    return signIn(c, member.id);
  },
  logout: async (c) => {
    await endSession(c);
    c.header("Clear-Site-Data", '"cookies","storage"');
  },
  passkeyOptions: async () => {
    const options = await authenticationOptions();
    return { challengeId: await saveChallenge(options.challenge, null), options: { ...options } };
  },
  passkeyLogin: async (c, { body: { challengeId, credential } }) => {
    const challenge = await takeChallenge(challengeId, null);
    const passkey = await findPasskey(credential.id);
    if (!challenge || !passkey) throw unauthorized("Invalid credentials");

    const member = await getAccountMember(passkey.memberId);
    if (member?.isActive !== 1) throw unauthorized("Invalid credentials");

    const counter = await verifyAuthentication(credential, challenge, passkey);
    if (counter === null) throw unauthorized("Invalid credentials");

    await markPasskeyUsed(passkey.id, counter);
    return signIn(c, member.id);
  },
});
