import { PublicationKindCodeSchema, PublicPublicationWithAuthorsSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { notFound } from "../../../lib/errors/app-error.js";
import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { getPublication, listPublications } from "../../../services/publication/queries.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });
const ReferenceId = z.coerce.number().int().positive();
const ListQuery = z.object({
  kindCode: PublicationKindCodeSchema.optional(),
  event: ReferenceId.optional(),
  journal: ReferenceId.optional(),
  university: ReferenceId.optional(),
});

router.get("/", validate("query", ListQuery), async (c) => {
  const { kindCode, event, journal, university } = c.req.valid("query");
  const publications = await listPublications(c.get("locale"), {
    kindCode,
    eventId: event,
    journalId: journal,
    universityId: university,
  });
  return respond(c, z.array(PublicPublicationWithAuthorsSchema), publications);
});

router.get("/:id", validate("param", IdParam), async (c) => {
  const publication = await getPublication(c.req.valid("param").id, c.get("locale"));
  if (!publication) throw notFound();
  return respond(c, PublicPublicationWithAuthorsSchema, publication);
});

export default router;
