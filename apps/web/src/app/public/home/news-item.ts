import { dateText } from "@app/shared/utils/date";
import type { PublicNewsListItem } from "@gmcan/contracts/public";

import type { HomeNewsItem } from "./types";

export function homeNewsItem(item: PublicNewsListItem, locale: string): HomeNewsItem {
  return {
    slug: item.slug,
    title: item.title,
    kind: item.newsKindName,
    publishedAt: item.publishedAt,
    dateLabel: dateText(item.publishedAt, "d MMM y", locale),
    author: item.authorName,
  };
}
