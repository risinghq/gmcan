import { beforeEach, describe, expect, test } from "bun:test";

import { Hono } from "hono";

import { db } from "../db/client.js";
import { onError } from "../middleware/error.js";
import { emailRoutes } from "../routes/public/operational/email.js";
import { saveEmailSettings } from "../services/email-settings.js";
import type { Mail } from "../services/mail.js";

const APPLICATION = {
  profile: "student",
  name: "Ana <b>Torres</b>\r\nBcc: x@example.test",
  email: "ana@example.test",
  phone: null,
  affiliation: "UNMSM, Física",
  researchLine: "Nanomagnetismo",
  message: "Quiero hacer mi tesis\nsobre grafeno.",
};

beforeEach(() => saveEmailSettings({ applicationRecipient: "applications@example.test" }));

function apply(body: object) {
  const sent: Mail[] = [];
  const host = new Hono();
  host.onError(onError);
  host.route("/", emailRoutes({ assertConfigured() {}, send: async (mail) => void sent.push(mail) }).router);

  const response = host.request("/contact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { response, sent };
}

describe("an application from the join page", () => {
  test("is refused until an administrator says who receives it", async () => {
    await db.deleteFrom("email_settings").execute();
    const { response, sent } = apply(APPLICATION);

    expect((await response).status).toBe(503);
    expect(sent).toEqual([]);
  });

  test("reaches the saved address with every answer escaped", async () => {
    const { response, sent } = apply(APPLICATION);

    expect((await response).status).toBe(200);
    expect(sent).toHaveLength(1);
    const [mail] = sent as [Mail];
    expect(mail.to).toEqual(["applications@example.test"]);
    expect(mail.subject).toBe("GMCAN: Estudiante o tesista - Ana <b>Torres</b> Bcc: x@example.test");
    expect(mail.html).toContain("Ana &#60;b&#62;Torres&#60;/b&#62;");
    expect(mail.html).toContain("UNMSM, Física");
    expect(mail.html).toContain("Nanomagnetismo");
    expect(mail.html).toContain("Quiero hacer mi tesis\nsobre grafeno.");
  });

  test("names an undecided line and a missing phone", async () => {
    const { response, sent } = apply({ ...APPLICATION, researchLine: null });

    expect((await response).status).toBe(200);
    expect(sent[0]?.html).toContain("Aún no lo sabe");
    expect(sent[0]?.html).toContain("<strong>Teléfono:</strong> —");
  });

  test("refuses an unknown profile or a blank message", async () => {
    const attempts = [
      { ...APPLICATION, profile: "tourist" },
      { ...APPLICATION, message: "   " },
    ].map(apply);
    const responses = await Promise.all(attempts.map((attempt) => attempt.response));

    expect(responses.map((response) => response.status)).toEqual([400, 400]);
    expect(attempts.flatMap((attempt) => attempt.sent)).toEqual([]);
  });
});
