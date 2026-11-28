import { AdminUniversitySchema, UniversityTranslationSchema } from "@gmcan/contracts/admin";
import { Hono } from "hono";
import { z } from "zod";

import { translationsSchema } from "../../lib/admin-translations.js";
import { notFound } from "../../lib/errors/app-error.js";
import { created, ok, respond } from "../../lib/respond.js";
import { validate } from "../../lib/validate.js";
import {
  createUniversity,
  deleteUniversity,
  getUniversityTranslations,
  listUniversityTranslations,
  updateUniversity,
} from "../../services/ref.service.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });
const NamedTranslationBody = z.object({
  translations: translationsSchema(UniversityTranslationSchema.shape),
});

router.get("/university", async (c) => respond(c, z.array(AdminUniversitySchema), await listUniversityTranslations()));

router.get("/university/:id", validate("param", IdParam), async (c) => {
  const university = await getUniversityTranslations(c.req.valid("param").id);
  if (!university) throw notFound();
  return respond(c, AdminUniversitySchema, university);
});

router.post("/university", validate("json", NamedTranslationBody), async (c) => {
  const { translations } = c.req.valid("json");
  return created(c, await createUniversity(translations));
});

router.put("/university/:id", validate("param", IdParam), validate("json", NamedTranslationBody), async (c) => {
  await updateUniversity(c.req.valid("param").id, c.req.valid("json").translations);
  return ok(c);
});

router.delete("/university/:id", validate("param", IdParam), async (c) => {
  await deleteUniversity(c.req.valid("param").id);
  return ok(c);
});

export default router;
