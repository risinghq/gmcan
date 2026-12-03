import { Hono } from "hono";
import { z } from "zod";

import { assetResponse } from "../../../lib/upload.js";
import { validate } from "../../../lib/validate.js";
import { liveAsset } from "../../../services/assets/service.js";

const router = new Hono();
const Params = z.object({ assetId: z.coerce.number().int().positive() });

router.get("/:assetId/download", validate("param", Params), async (c) => {
  return assetResponse(await liveAsset(c.req.valid("param").assetId), { asAttachment: true });
});

router.get("/:assetId", validate("param", Params), async (c) => {
  return assetResponse(await liveAsset(c.req.valid("param").assetId), { asAttachment: false });
});

export default router;
