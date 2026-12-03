import { app } from "./app.js";
import { sweepExpiredResets } from "./services/account/password-reset.js";
import { sweepExpiredSessions } from "./services/session.js";

export default {
  fetch: app.fetch,
  async scheduled(_controller, _env, ctx) {
    ctx.waitUntil(Promise.all([sweepExpiredSessions(), sweepExpiredResets()]));
  },
} satisfies ExportedHandler;
