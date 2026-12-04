import { applyEach, maxLength, type SchemaPathTree } from "@angular/forms/signals";
import type { ArticleContent } from "@app/public/news-article/article.component";
import { filled } from "@app/shared/form-rules";
import { dayValue, today } from "@app/shared/utils/date";
import { personName } from "@app/shared/utils/person-name";
import type { AdminMemberListItem, AdminNews, NewsWrite } from "@gmcan/contracts/admin";
import { type Locale, translationsBy } from "@gmcan/contracts/locale";
import type { NewsKindCode, NewsStatusCode } from "@gmcan/contracts/public";

/** Native selects hold text, so the author and the kind are strings until the news is sent. */
export interface NewsFields {
  publishedAt: string;
  authorId: string;
  newsKindCode: string;
  translations: AdminNews["translations"];
}

export function newsFields(item: AdminNews | null): NewsFields {
  return {
    publishedAt: item ? dayValue(item.publishedAt) : today(),
    authorId: item ? String(item.authorId) : "",
    newsKindCode: item?.newsKindCode ?? "",
    translations: item?.translations ?? translationsBy(() => ({ title: "", summary: "", body: "" })),
  };
}

export function newsRules(news: SchemaPathTree<NewsFields>): void {
  filled(news.publishedAt);
  filled(news.authorId);
  filled(news.newsKindCode);
  applyEach(news.translations, (fields) => {
    filled(fields.title);
    maxLength(fields.title, 100);
    filled(fields.summary);
    maxLength(fields.summary, 500);
    filled(fields.body);
  });
}

/** `newsRules` guarantees the author and the kind are chosen. */
export function toNewsWrite(value: NewsFields, statusCode: NewsStatusCode): NewsWrite {
  const { publishedAt, authorId, newsKindCode, translations } = value;
  return {
    statusCode,
    publishedAt,
    authorId: Number(authorId),
    newsKindCode: newsKindCode as NewsKindCode,
    translations,
  };
}

export interface PreviewSources {
  author: AdminMemberListItem | undefined;
  kindName: string;
  asset: string | null;
}

/** The article as the public page would show it, before it is saved. */
export function toArticleContent(value: NewsFields, locale: Locale, sources: PreviewSources): ArticleContent {
  const { author } = sources;
  return {
    ...value.translations[locale],
    asset: sources.asset,
    publishedAt: value.publishedAt || today(),
    newsKindName: sources.kindName,
    authorName: author ? personName(author) : "",
    authorSlug: "",
    authorPhotoUrl: author?.photoUrl ?? null,
  };
}
