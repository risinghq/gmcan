import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { PersonComponent } from "@app/dashboard/components/person.component";
import { ListTable } from "@app/dashboard/lists/list-table";
import { SortHeaderComponent } from "@app/dashboard/lists/sort-header.component";
import { urlPage } from "@app/dashboard/lists/url-page";
import { PaginationComponent } from "@app/shared/components/pagination/pagination.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import { PublicPublicationsApi } from "@gmcan/contracts/routes";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST, item, newItem } from "../../paths";
import { type PublicationRow, publicationRows, publicationSearchText, publicationSort } from "../publication-row";

@Component({
  selector: "app-article-list",
  templateUrl: "./article-list.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    EmptyListComponent,
    PersonComponent,
    TabLinksComponent,
    SortHeaderComponent,
    PaginationComponent,
  ],
})
export default class ArticleListPage {
  private readonly router = inject(Router);
  private readonly lookup = inject(LookupService);

  protected readonly tabs = sectionTabs(SECTIONS.articles, LIST.articles);
  private readonly publications = toSignal(
    inject(ApiClient).call(PublicPublicationsApi.endpoints.list, { query: { kindCode: "journal_article" } }),
  );

  protected readonly articles = new ListTable<PublicationRow>({
    rows: () => {
      const publications = this.publications();
      return publications && publicationRows(publications, this.lookup);
    },
    page: urlPage(),
    search: publicationSearchText,
    sort: publicationSort,
  });

  protected addArticle(): void {
    this.router.navigateByUrl(newItem(LIST.articles));
  }

  protected editArticulo(id: number): void {
    this.router.navigateByUrl(item(LIST.articles, id));
  }
}
