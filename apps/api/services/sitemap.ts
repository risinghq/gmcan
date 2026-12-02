import type { Sitemap } from "@gmcan/contracts/public";

import { db } from "../db/client.js";
import { publicLocalizedMemberSelectQuery } from "./member/read-model.js";

export async function listSitemapEntries(): Promise<Sitemap> {
  const [news, members] = await Promise.all([
    db.selectFrom("news").select(["slug", "updatedAt"]).where("statusCode", "=", "published").orderBy("id").execute(),
    publicLocalizedMemberSelectQuery("es")
      .clearSelect()
      .select(["member.slug as slug", "member.updatedAt as updatedAt"])
      .orderBy("member.id")
      .execute(),
  ]);
  return { news, members };
}
