import {
  PublicNewsDetailSchema,
  PublicNewsListQuerySchema,
  PublicNewsListResponseSchema,
  SlugParamSchema,
} from "@gmcan/contracts/public";
import { Hono } from "hono";

import { notFound } from "../../../lib/errors/app-error.js";
import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { getPublicNewsDetail, listPublicNews } from "../../../services/news.service.js";

const router = new Hono();

router.get("/", validate("query", PublicNewsListQuerySchema), async (c) => {
  return respond(c, PublicNewsListResponseSchema, await listPublicNews(c.get("locale"), c.req.valid("query")));
});

router.get("/:slug", validate("param", SlugParamSchema), async (c) => {
  const row = await getPublicNewsDetail(c.req.valid("param").slug, c.get("locale"));
  if (!row) throw notFound();
  return respond(c, PublicNewsDetailSchema, row);
});

export default router;
