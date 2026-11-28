import {
  PublicAboutSchema,
  PublicEquipmentSchema,
  PublicGroupSchema,
  PublicSoftwareSchema,
} from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { notFound } from "../../../lib/errors/app-error.js";
import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { resolveAssetAccessUrls } from "../../../services/assets/service.js";
import {
  listAboutLocalized,
  listEquipment,
  listGroupsLocalized,
  listSoftwareLocalized,
  resolveGroupAssets,
} from "../../../services/group.service.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });
const GroupIdParam = z.object({ groupId: z.coerce.number().int().positive() });

router.get("/", async (c) => {
  const [row] = await listGroupsLocalized(c.get("locale"));
  if (!row) throw notFound();
  return respond(c, PublicGroupSchema, { ...row, assets: await resolveGroupAssets(row.id) });
});

router.get("/:id/about", validate("param", IdParam), async (c) => {
  const rows = await listAboutLocalized(c.req.valid("param").id, c.get("locale"));
  const assets = await resolveAssetAccessUrls({
    ownerType: "about",
    ownerIds: rows.map((row) => row.id),
    slot: "photo",
  });
  return respond(
    c,
    z.array(PublicAboutSchema),
    rows.map((row) => Object.assign(row, { asset: assets.get(row.id) ?? null })),
  );
});

router.get("/:groupId/software", validate("param", GroupIdParam), async (c) => {
  const rows = await listSoftwareLocalized(c.get("locale"), c.req.valid("param").groupId);
  return respond(c, z.array(PublicSoftwareSchema), rows);
});

router.get("/:groupId/equipment", validate("param", GroupIdParam), async (c) => {
  return respond(c, z.array(PublicEquipmentSchema), await listEquipment(c.req.valid("param").groupId));
});

export default router;
