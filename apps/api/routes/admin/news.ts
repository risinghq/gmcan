import {
  AdminNewsListQuerySchema,
  AdminNewsListResponseSchema,
  AdminNewsSchema,
  NewsTranslationSchema,
  NewsWriteFieldsSchema,
} from "@gmcan/contracts/admin";
import { Hono } from "hono";
import { z } from "zod";

import { translationsSchema } from "../../lib/admin-translations.js";
import { notFound } from "../../lib/errors/app-error.js";
import { created, ok, respond } from "../../lib/respond.js";
import { validate } from "../../lib/validate.js";
import { requirePermission } from "../../middleware/authz.js";
import { resolveAssetAccessUrl } from "../../services/assets/service.js";
import {
  createNews,
  deleteNews,
  getNewsItem,
  listAdminNews,
  type NewsUpsertInput,
  toAdminNewsView,
  updateNews,
} from "../../services/news.service.js";

const router = new Hono();
const IdParam = z.object({ id: z.coerce.number().int().positive() });

const NewsBody = NewsWriteFieldsSchema.extend({ translations: translationsSchema(NewsTranslationSchema.shape) });

router.use("*", async (c, next) => {
  if (c.req.method === "GET") return requirePermission("news.read")(c, next);
  return requirePermission("news.write")(c, next);
});

router.get("/", validate("query", AdminNewsListQuerySchema), async (c) => {
  const locale = c.get("locale");
  const query = c.req.valid("query");
  return respond(c, AdminNewsListResponseSchema, await listAdminNews(locale, query));
});

router.get("/:id", validate("param", IdParam), async (c) => {
  const { id } = c.req.valid("param");
  const row = await getNewsItem(id);
  if (!row) throw notFound();
  const view = await toAdminNewsView(row);
  return respond(c, AdminNewsSchema, {
    ...view,
    asset: await resolveAssetAccessUrl({ ownerType: "news", ownerId: view.id, slot: "photo" }),
  });
});

router.post("/", validate("json", NewsBody), async (c) => {
  const data: NewsUpsertInput = c.req.valid("json");
  const id = await createNews(data);
  return created(c, id);
});

router.put("/:id", validate("param", IdParam), validate("json", NewsBody), async (c) => {
  const { id } = c.req.valid("param");
  const data: NewsUpsertInput = c.req.valid("json");
  await updateNews(id, data);
  return ok(c);
});

router.delete("/:id", validate("param", IdParam), async (c) => {
  const { id } = c.req.valid("param");
  await deleteNews(id);
  return ok(c);
});

export default router;
