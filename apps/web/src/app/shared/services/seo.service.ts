import { DOCUMENT } from "@angular/common";
import { Injectable, inject } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import { languagePath, type SiteLanguage } from "@app/shared/site-language";
import type { PublicGroup } from "@gmcan/contracts/public";

import { SessionService } from "./session.service";
import { SiteUrls } from "./site-urls";

type StructuredData = Record<string, unknown>;

const OG_LOCALES: Record<SiteLanguage, string> = { es: "es_PE", en: "en_US" };

/** Sized 1.91:1, the ratio large link previews crop to. The alt text repeats the words drawn on it. */
const SHARE_CARD = {
  path: "img/og.jpg",
  width: 1200,
  height: 630,
  alt: "GMCAN, Grupo de Investigación de Métodos Computacionales Aplicado a Nanomateriales, UNMSM",
};

function languageUrl(site: string, path: string, language: SiteLanguage): string {
  const { pathname } = new URL(path, site);
  return new URL(languagePath(pathname, language), site).toString();
}

/** Owns the head tags that describe the current page to crawlers and link previews. */
@Injectable({ providedIn: "root" })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly session = inject(SessionService);
  private readonly urls = inject(SiteUrls);
  private siteDescription = "";
  private pageDescribed = false;

  setPageTitle(title: string): void {
    this.title.setTitle(title);
    this.meta.updateTag({ property: "og:title", content: title });
    this.meta.updateTag({ name: "twitter:title", content: title });
  }

  setDescription(description: string): void {
    this.pageDescribed = true;
    this.writeDescription(description);
  }

  private writeDescription(description: string): void {
    const content = description.replace(/\s+/g, " ").trim().slice(0, 300);
    if (!content) return;
    this.meta.updateTag({ name: "description", content });
    this.meta.updateTag({ property: "og:description", content });
    this.meta.updateTag({ name: "twitter:description", content });
  }

  /** A page's own image, or the site's share card when it has none. */
  setImage(url: string | null | undefined): void {
    const content = url || this.urls.page(SHARE_CARD.path);
    this.meta.updateTag({ property: "og:image", content });
    this.meta.updateTag({ name: "twitter:image", content });

    if (url) {
      for (const tag of ["og:image:width", "og:image:height", "og:image:alt"]) this.meta.removeTag(`property="${tag}"`);
      return;
    }
    this.meta.updateTag({ property: "og:image:width", content: String(SHARE_CARD.width) });
    this.meta.updateTag({ property: "og:image:height", content: String(SHARE_CARD.height) });
    this.meta.updateTag({ property: "og:image:alt", content: SHARE_CARD.alt });
  }

  setStructuredData(data: StructuredData | null): void {
    this.writeJsonLd("page-ld", data);
  }

  /** The group's own details: the site-wide description and the Organization record. */
  setGroup(group: PublicGroup): void {
    this.siteDescription = group.summary;
    if (!this.pageDescribed) this.writeDescription(this.siteDescription);
    this.writeJsonLd("site-ld", {
      "@context": "https://schema.org",
      "@type": "ResearchOrganization",
      name: group.fullName,
      alternateName: group.name,
      url: this.urls.site,
      logo: this.urls.page("img/gmcan.jpg"),
      email: group.email,
      telephone: group.phone,
      address: group.address,
      parentOrganization: { "@type": "CollegeOrUniversity", name: "Universidad Nacional Mayor de San Marcos" },
    });
  }

  /** Resets the page-level tags for a new route; the page then overrides what it knows better. */
  startPage(path: string): void {
    const language = this.session.siteLanguage;
    const canonical = languageUrl(this.urls.site, path, language);
    this.setLink("canonical", canonical);
    this.setLink("alternate", languageUrl(this.urls.site, path, "es"), "es");
    this.setLink("alternate", languageUrl(this.urls.site, path, "en"), "en");
    this.setLink("alternate", languageUrl(this.urls.site, path, "es"), "x-default");
    this.meta.updateTag({ property: "og:url", content: canonical });
    this.meta.updateTag({ property: "og:locale", content: OG_LOCALES[language] });
    this.meta.updateTag({ property: "og:type", content: "website" });
    this.meta.updateTag({ property: "og:site_name", content: "GMCAN" });
    this.meta.updateTag({ name: "twitter:card", content: "summary_large_image" });
    this.pageDescribed = false;
    this.writeDescription(this.siteDescription);
    this.setImage(null);
    this.setStructuredData(null);
  }

  private setLink(rel: string, href: string, hreflang?: string): void {
    const selector = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`;
    let link = this.document.head.querySelector<HTMLLinkElement>(selector);
    if (!link) {
      link = this.document.createElement("link");
      link.rel = rel;
      if (hreflang) link.hreflang = hreflang;
      this.document.head.appendChild(link);
    }
    link.href = href;
  }

  private writeJsonLd(id: string, data: StructuredData | null): void {
    let script = this.document.getElementById(id);
    if (!data) {
      script?.remove();
      return;
    }
    if (!script) {
      script = this.document.createElement("script");
      script.id = id;
      script.setAttribute("type", "application/ld+json");
      this.document.head.appendChild(script);
    }
    // Escaping `<` keeps content such as `</script>` from closing the element.
    script.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
  }
}
