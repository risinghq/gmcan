import { applyEach, type FieldTree, maxLength, type SchemaPathTree } from "@angular/forms/signals";
import type { MemberOption } from "@app/dashboard/forms/named-option";
import { filled } from "@app/shared/form-rules";
import { dayValue, today } from "@app/shared/utils/date";
import type { AdminNews, NewsWrite } from "@gmcan/contracts/admin";
import { DEFAULT_LOCALE, type Locale, translationsBy } from "@gmcan/contracts/locale";
import type { NewsArticle, NewsStatusCode } from "@gmcan/contracts/public";

/** Native selects hold text, so the author and the kind are strings until the news is sent. */
export interface NewsFields {
  publishedAt: string;
  authorId: string;
  newsKindId: string;
  translations: AdminNews["translations"];
}

export function newsFields(item: AdminNews | null, defaultAuthorId = ""): NewsFields {
  return {
    publishedAt: item ? dayValue(item.publishedAt) : today(),
    authorId: item ? String(item.authorId) : defaultAuthorId,
    newsKindId: item ? String(item.newsKindId) : "",
    translations: item?.translations ?? translationsBy(() => ({ title: "", summary: "", body: "" })),
  };
}

export function newsRules(news: SchemaPathTree<NewsFields>): void {
  filled(news.publishedAt);
  filled(news.authorId);
  filled(news.newsKindId);
  applyEach(news.translations, (fields) => {
    filled(fields.title);
    maxLength(fields.title, 100);
    filled(fields.summary);
    maxLength(fields.summary, 500);
    filled(fields.body);
  });
}

/** Whether the news can be kept as a draft: only blank text may be wrong with it, and it has a title to be found by. */
export function draftReady(news: FieldTree<NewsFields>): boolean {
  const { publishedAt, authorId, newsKindId, translations } = news().value();
  const identified = [publishedAt, authorId, newsKindId, translations[DEFAULT_LOCALE].title].every((text) =>
    text.trim(),
  );
  return (
    identified &&
    news()
      .errorSummary()
      .every((error) => error.kind === "required")
  );
}

/** `draftReady` guarantees the author and the kind are chosen. */
export function toNewsWrite(value: NewsFields, statusCode: NewsStatusCode): NewsWrite {
  const { publishedAt, authorId, newsKindId, translations } = value;
  return {
    statusCode,
    publishedAt,
    authorId: Number(authorId),
    newsKindId: Number(newsKindId),
    translations,
  };
}

export interface PreviewSources {
  author: MemberOption | undefined;
  kindName: string;
  asset: string | null;
}

/** The article as the public page would show it, before it is saved. */
export function toArticleContent(value: NewsFields, locale: Locale, sources: PreviewSources): NewsArticle {
  const { author } = sources;
  return {
    ...value.translations[locale],
    asset: sources.asset,
    publishedAt: value.publishedAt || today(),
    newsKindName: sources.kindName,
    authorName: author?.name ?? "",
    authorSlug: "",
    authorPhotoUrl: author?.photoUrl ?? null,
  };
}
