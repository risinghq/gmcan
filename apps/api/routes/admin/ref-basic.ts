import { JournalSchema } from "@gmcan/contracts/admin";
import { Hono } from "hono";
import { z } from "zod";

import { notFound } from "../../lib/errors/app-error.js";
import { created, ok, respond } from "../../lib/respond.js";
import { validate } from "../../lib/validate.js";
import { createJournal, deleteJournal, getJournal, listJournals, updateJournal } from "../../services/ref.service.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });
const JournalBody = z.object({ name: z.string().min(1) });

router.get("/journal", async (c) => respond(c, z.array(JournalSchema), await listJournals()));
router.get("/journal/:id", validate("param", IdParam), async (c) => {
  const row = await getJournal(c.req.valid("param").id);
  if (!row) throw notFound();
  return respond(c, JournalSchema, row);
});
router.post("/journal", validate("json", JournalBody), async (c) => {
  return created(c, await createJournal(c.req.valid("json")));
});
router.put("/journal/:id", validate("param", IdParam), validate("json", JournalBody), async (c) => {
  await updateJournal(c.req.valid("param").id, c.req.valid("json"));
  return ok(c);
});
router.delete("/journal/:id", validate("param", IdParam), async (c) => {
  await deleteJournal(c.req.valid("param").id);
  return ok(c);
});

export default router;
