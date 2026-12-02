import { AdminAuthApi } from "@gmcan/contracts/api";

import { routes } from "../../lib/bind.js";
import { unauthorized } from "../../lib/errors/app-error.js";
import { verifyPassword } from "../../lib/password.js";
import { createSession, destroySession } from "../../middleware/session.js";
import { getAccountView } from "../../services/account/queries.js";
import { getMemberByEmail } from "../../services/member/queries.js";

export default routes(AdminAuthApi, {
  login: async (c, { body: { email, password } }) => {
    const member = await getMemberByEmail(email);
    if (!member || member.isActive !== 1) throw unauthorized("Invalid credentials");
    if (!(await verifyPassword(password, member.passwordHash))) throw unauthorized("Invalid credentials");

    await createSession(c, member.id);
    const user = await getAccountView(member.id);
    if (!user) throw unauthorized("Invalid credentials");
    return { user };
  },
  logout: async (c) => {
    await destroySession(c);
    c.header("Clear-Site-Data", '"cookies","storage"');
  },
});
