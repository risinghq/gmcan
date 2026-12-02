import { GLOBAL } from "@app/shared/services/global";
import type { PublicNewsDetail } from "@gmcan/contracts/public";

export function newsArticleData(item: PublicNewsDetail, url: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: item.summary,
    image: item.asset ? [item.asset] : undefined,
    datePublished: item.publishedAt,
    dateModified: item.updatedAt ?? item.publishedAt,
    author: item.authorName
      ? {
          "@type": "Person",
          name: item.authorName,
          url: item.authorSlug ? GLOBAL.app(`members/${item.authorSlug}`) : undefined,
        }
      : undefined,
    publisher: { "@type": "ResearchOrganization", name: "GMCAN", logo: GLOBAL.app("img/gmcan.jpg") },
    mainEntityOfPage: url,
  };
}
