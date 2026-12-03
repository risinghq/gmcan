import type { NewsWrite } from "@gmcan/contracts/admin";
import type { RawBuilder } from "kysely";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";
import { defaultLocaleValue } from "../../lib/locales.js";
import { slotWrite } from "../assets/service.js";
import type { SlotFile } from "../assets/types.js";
import { newSlug } from "../slug.js";

function toNewsRow(data: NewsWrite) {
  return {
    statusCode: data.statusCode,
    publishedAt: data.publishedAt,
    authorId: data.authorId,
    newsKindCode: data.newsKindCode,
  };
}

function insertNewsTranslations(newsId: number | RawBuilder<number>, translations: NewsWrite["translations"]) {
  return db.insertInto("news_translation").values(
    Object.entries(translations).map(([locale, tr]) => ({
      newsId,
      locale,
      title: tr.title,
      summary: tr.summary,
      body: tr.body,
    })),
  );
}

export async function createNews(data: NewsWrite, photo: SlotFile | null = null) {
  const now = new Date().toISOString();
  const slug = await newSlug("news", defaultLocaleValue(data.translations)?.title ?? "");
  const results = await atomic([
    db.insertInto("news").values({
      ...toNewsRow(data),
      slug,
      publishedAt: data.publishedAt ?? now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
    }),
    insertNewsTranslations(lastInsertId("news"), data.translations),
    ...(await slotWrite("news", "photo", lastInsertId("news"), photo)),
  ]);
  return insertedId(results, 0);
}

export async function updateNews(id: number, data: NewsWrite, photo: SlotFile | null = null) {
  const now = new Date().toISOString();
  await atomic([
    db
      .updateTable("news")
      .set({ ...toNewsRow(data), updatedAt: now })
      .where("id", "=", id),
    db.deleteFrom("news_translation").where("newsId", "=", id),
    insertNewsTranslations(id, data.translations),
    ...(await slotWrite("news", "photo", id, photo)),
  ]);
}

export async function deleteNews(id: number) {
  await db.deleteFrom("news").where("id", "=", id).execute();
}
