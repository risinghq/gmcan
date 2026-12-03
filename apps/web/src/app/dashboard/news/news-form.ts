import { FormControl, FormGroup, Validators } from "@angular/forms";
import { localeForm } from "@app/dashboard/forms/locale-form";
import type { ArticleContent } from "@app/public/news-article/article.component";
import { parseLocalDate, toIsoDate } from "@app/shared/utils/date";
import { personName } from "@app/shared/utils/person-name";
import type { AdminMemberListItem, AdminNews, NewsWrite } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { NewsKindCode, NewsStatusCode } from "@gmcan/contracts/public";

import { requiredText } from "../forms/text-fields";

export function newsForm() {
  return new FormGroup({
    publishedAt: new FormControl<Date | null>(null, Validators.required),
    authorId: new FormControl<number | null>(null, Validators.required),
    newsKindCode: new FormControl<NewsKindCode | null>(null, Validators.required),
    translations: localeForm(() => ({ title: requiredText(), summary: requiredText(), body: requiredText() })),
  });
}

type NewsFormValue = ReturnType<ReturnType<typeof newsForm>["getRawValue"]>;

export function newsValue(item: AdminNews): Partial<NewsFormValue> {
  return {
    publishedAt: parseLocalDate(item.publishedAt) ?? null,
    authorId: item.authorId,
    newsKindCode: item.newsKindCode,
    translations: item.translations,
  };
}

/** The required validators guarantee the shared fields. */
export function toNewsWrite(value: NewsFormValue, statusCode: NewsStatusCode): NewsWrite {
  const { publishedAt, authorId, newsKindCode, translations } = value;
  if (!publishedAt || authorId === null || !newsKindCode) throw new Error("The news form is incomplete");
  return { statusCode, publishedAt: toIsoDate(publishedAt), authorId, newsKindCode, translations };
}

export interface PreviewSources {
  author: AdminMemberListItem | undefined;
  kindName: string;
  asset: string | null;
}

/** The article as the public page would show it, before it is saved. */
export function toArticleContent(value: NewsFormValue, locale: Locale, sources: PreviewSources): ArticleContent {
  const fields = value.translations[locale];
  const { author } = sources;
  return {
    title: fields?.title ?? "",
    summary: fields?.summary ?? "",
    body: fields?.body ?? "",
    asset: sources.asset,
    publishedAt: toIsoDate(value.publishedAt ?? new Date()),
    newsKindName: sources.kindName,
    authorName: author ? personName(author) : "",
    authorSlug: "",
    authorPhotoUrl: author?.photoUrl ?? null,
  };
}
