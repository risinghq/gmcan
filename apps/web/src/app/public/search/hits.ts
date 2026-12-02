import { Injectable, inject } from "@angular/core";
import type { Params } from "@angular/router";
import { publicationDisplay, publicationLink } from "@app/public/components/publication-display";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";
import { dateText } from "@app/shared/utils/date";
import type { GlobalSearchResults } from "@gmcan/contracts/public";

import type { SearchGroup } from "./query";

export interface SearchHit {
  key: string;
  group: SearchGroup;
  type: string;
  meta: string;
  title: string;
  link: string;
  external: boolean;
  queryParams?: Params;
  sub: string;
}

type Results<K extends keyof GlobalSearchResults> = GlobalSearchResults[K];

const joined = (separator: string, ...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(separator);

@Injectable({ providedIn: "root" })
export class SearchHits {
  private readonly lookup = inject(LookupService);
  private readonly language = inject(SessionService).language;

  build(results: GlobalSearchResults): SearchHit[] {
    return [
      ...this.publications(results.publications),
      ...this.projects(results.projects),
      ...this.members(results.members),
      ...this.news(results.news),
    ];
  }

  private publications(items: Results<"publications">): SearchHit[] {
    const display = publicationDisplay(this.lookup, this.language().locale);

    return items.map((item) => {
      const pub = display(item);
      const file = pub.kindCode === "conference_paper" ? null : pub.asset?.inline;
      const href = publicationLink(pub) ?? file;

      return {
        key: `publication-${pub.id}`,
        group: "publications",
        type: pub.kindLabel,
        meta: joined(" · ", this.year(pub.publishedAt), pub.venue),
        title: pub.title,
        link: href ?? "/publications",
        external: !!href,
        queryParams: href ? undefined : { type: pub.kindCode, q: pub.title },
        sub: pub.authors.map((author) => author.name).join(", "),
      };
    });
  }

  private projects(items: Results<"projects">): SearchHit[] {
    const { homePage, projectText, searchText } = this.language();

    return items.map((project) => {
      const start = this.year(project.startDate);
      const period = project.endDate ? `${start} – ${this.year(project.endDate)}` : `${projectText.since} ${start}`;
      const team = project.members.map((member) => member.name).join(", ");

      return {
        key: `project-${project.id}`,
        group: "projects",
        type: project.endDate ? searchText.finishedProject : homePage.ongoingProject,
        meta: `${project.code} · ${period}`,
        title: project.title,
        link: "/projects",
        external: false,
        queryParams: project.endDate ? { status: "finished" } : undefined,
        sub: joined(" · ", project.researchLine, team),
      };
    });
  }

  private members(items: Results<"members">): SearchHit[] {
    const types = new Map(this.lookup.memberTypes().map((type) => [type.code, type.nameSingular]));
    const { searchText } = this.language();

    return items.map((member) => ({
      key: `member-${member.slug}`,
      group: "members",
      type: searchText.member,
      meta: types.get(member.memberTypeCode) ?? "",
      title: this.lookup.memberName(member),
      link: `/members/${member.slug}`,
      external: false,
      sub: "",
    }));
  }

  private news(items: Results<"news">): SearchHit[] {
    const { locale, newsText, searchText } = this.language();

    return items.map((item) => ({
      key: `news-${item.id}`,
      group: "news",
      type: searchText.news,
      meta: dateText(item.publishedAt, "d MMM y", locale),
      title: item.title,
      link: `/news/${item.slug}`,
      external: false,
      sub: item.authorName ? `${newsText.by} ${item.authorName}` : "",
    }));
  }

  private year(value: string | null): string {
    return dateText(value, "y", this.language().locale);
  }
}
