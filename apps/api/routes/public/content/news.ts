import { PublicNewsListQuerySchema, SlugParamSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";

import { notFound } from "../../../lib/errors/app-error.js";
import { validate } from "../../../lib/validate.js";
import { getPublicNewsDetail, listPublicNews } from "../../../services/news.service.js";

const router = new Hono();

router.get("/", validate("query", PublicNewsListQuerySchema), async (c) => {
  const locale = c.get("locale");
  const query = c.req.valid("query");
  const response = await listPublicNews(locale, {
    q: query.q,
    newsKindCode: query.newsKindCode,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
    page: query.page,
    pageSize: query.pageSize,
  });
  return c.json(response);
});

router.get("/:slug", validate("param", SlugParamSchema), async (c) => {
  const locale = c.get("locale");
  const { slug } = c.req.valid("param");
  const row = await getPublicNewsDetail(slug, locale);
  if (!row) throw notFound();
  return c.json(row);
});

export default router;
