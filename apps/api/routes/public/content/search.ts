import { GlobalSearchResultsSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { globalSearch } from "../../../services/search.service.js";

const router = new Hono();

const SearchQuery = z.object({
  q: z.string().default(""),
  types: z.string().default("publications,members,news,projects"),
});

router.get("/", validate("query", SearchQuery), async (c) => {
  const { q, types } = c.req.valid("query");
  const requested = new Set(types.split(",").map((t) => t.trim()));
  return respond(c, GlobalSearchResultsSchema, await globalSearch(q.trim(), requested, c.get("locale")));
});

export default router;
