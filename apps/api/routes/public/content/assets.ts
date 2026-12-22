import { Hono } from "hono";
import * as z from "zod";

import { fileResponse } from "../../../http/file-response.js";
import { validate } from "../../../http/validate.js";
import { openAsset } from "../../../services/assets/service.js";

const router = new Hono();
const Params = z.object({ assetId: z.coerce.number().int().positive() });

router.get("/:assetId/download", validate("param", Params), async (c) => {
  const { object, downloadName } = await openAsset(c.req.valid("param").assetId);
  return fileResponse(object, { attachment: downloadName });
});

router.get("/:assetId", validate("param", Params), async (c) => {
  const { object } = await openAsset(c.req.valid("param").assetId);
  return fileResponse(object, "inline");
});

export default router;
