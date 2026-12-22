import { app } from "./app.js";
import { sweepExpiredResets } from "./services/account/password-reset.js";
import { purgeBucket } from "./services/assets/purge.js";
import { sweepExpiredChallenges } from "./services/passkey/challenge.js";
import { sweepExpiredSessions } from "./services/session.js";
import { sweepExpiredCalls } from "./services/visitor-calls.js";

export default {
  fetch: app.fetch,
  async scheduled(_controller, _env, ctx) {
    ctx.waitUntil(
      Promise.all([
        sweepExpiredSessions(),
        sweepExpiredResets(),
        sweepExpiredChallenges(),
        sweepExpiredCalls(),
        purgeBucket(),
      ]),
    );
  },
} satisfies ExportedHandler;
