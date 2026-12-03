import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { WithNewsComponent } from "@app/public/components/with-news.component";
import { SeoService } from "@app/shared/services/seo.service";
import { SiteUrls } from "@app/shared/services/site-urls";
import { pageNumber } from "@app/shared/utils/paginate";
import { personName } from "@app/shared/utils/person-name";

import type { MemberProfile } from "./data";
import { MemberHeaderComponent } from "./header.component";
import { MemberPublicationsComponent } from "./publications.component";

@Component({
  selector: "app-member-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, MemberHeaderComponent, MemberPublicationsComponent, WithNewsComponent],
  templateUrl: "./member.page.html",
  styleUrl: "./member.page.scss",
})
export default class MemberPage {
  private readonly seo = inject(SeoService);
  private readonly urls = inject(SiteUrls);
  protected readonly membersLabel = $localize`Miembros`;

  readonly profile = input.required<MemberProfile>();
  readonly page = input<string>();

  protected readonly pageNumber = computed(() => pageNumber(this.page()));

  constructor() {
    effect(() => {
      const { member, typeName } = this.profile();
      if (member.bio) this.seo.setDescription(member.bio);
      this.seo.setImage(member.photoUrl);
      this.seo.setStructuredData({
        "@context": "https://schema.org",
        "@type": "Person",
        name: personName(member),
        image: member.photoUrl || undefined,
        jobTitle: typeName || undefined,
        description: member.bio,
        affiliation: { "@type": "ResearchOrganization", name: "GMCAN", url: this.urls.site },
      });
    });
  }
}
