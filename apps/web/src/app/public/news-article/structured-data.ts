import type { SiteUrls } from "@app/shared/services/site-urls";
import type { PublicNewsDetail } from "@gmcan/contracts/public";

export function newsArticleData(item: PublicNewsDetail, urls: SiteUrls): Record<string, unknown> {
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
          url: item.authorSlug ? urls.page(`members/${item.authorSlug}`) : undefined,
        }
      : undefined,
    publisher: { "@type": "ResearchOrganization", name: "GMCAN", logo: urls.page("img/gmcan.jpg") },
    mainEntityOfPage: urls.page(`news/${item.slug}`),
  };
}
