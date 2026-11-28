import { GlobalSearchResultsSchema } from "@gmcan/contracts/public";
import { Hono } from "hono";
import { z } from "zod";

import { respond } from "../../../lib/respond.js";
import { validate } from "../../../lib/validate.js";
import { resolveAssetAccessUrls } from "../../../services/assets/service.js";
import { memberFullName, resolveMemberPhotoViews } from "../../../services/member-photo.service.js";
import { globalSearch } from "../../../services/search.service.js";

const router = new Hono();

const SearchQuery = z.object({
  q: z.string().default(""),
  types: z.string().default("publications,members,news,projects"),
});

router.get("/", validate("query", SearchQuery), async (c) => {
  const locale = c.get("locale");
  const { q, types } = c.req.valid("query");
  const term = q.trim();

  if (term.length < 2) {
    return respond(c, GlobalSearchResultsSchema, { publications: [], members: [], news: [], projects: [] });
  }

  const requested = new Set(types.split(",").map((t) => t.trim()));
  const result = await globalSearch(term, requested, locale);

  const [newsAssets, photos] = await Promise.all([
    resolveAssetAccessUrls({ ownerType: "news", ownerIds: result.news.map((row) => row.id), slot: "photo" }),
    resolveMemberPhotoViews(
      [
        ...result.members.map((row) => ({ memberId: row.id, fullName: memberFullName(row) })),
        ...result.projects.flatMap((row) =>
          row.members.map((member) => ({ memberId: member.memberId, fullName: member.name })),
        ),
      ],
      locale,
    ),
  ]);

  return respond(c, GlobalSearchResultsSchema, {
    publications: result.publications,
    members: result.members.map((row) => Object.assign(row, photos.get(row.id)!)),
    news: result.news.map((row) => Object.assign(row, { asset: newsAssets.get(row.id) ?? null })),
    projects: result.projects.map((row) =>
      Object.assign(row, { members: row.members.map((member) => Object.assign(member, photos.get(member.memberId)!)) }),
    ),
  });
});

export default router;
