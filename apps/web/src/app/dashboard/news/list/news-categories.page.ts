import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";
import { LookupService } from "@app/shared/services/lookup.service";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { LIST } from "../../paths";

@Component({
  selector: "app-news-categories",
  templateUrl: "./news-categories.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ListToolbarComponent, EmptyListComponent, TabLinksComponent],
})
export default class NewsCategoriesPage {
  private readonly lookup = inject(LookupService);

  protected readonly tabs = sectionTabs(SECTIONS.news, LIST.newsCategories);
  protected readonly search = signal("");
  protected readonly categories = computed(() => {
    const search = this.search();
    return this.lookup.newsKinds().filter((kind) => kind.name.toLowerCase().includes(search));
  });

  protected filter(text: string): void {
    this.search.set(text.trim().toLowerCase());
  }
}
