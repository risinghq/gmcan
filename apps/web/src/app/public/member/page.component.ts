import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/shared/components/breadcrumb.component";
import { GLOBAL } from "@app/shared/services/global";
import { SeoService } from "@app/shared/services/seo.service";
import { SessionService } from "@app/shared/services/session.service";
import { pageNumber } from "@app/shared/utils/paginate";
import { personName } from "@app/shared/utils/person-name";

import type { MemberProfile } from "./data";
import { MemberHeaderComponent } from "./header.component";
import { MemberPublicationsComponent } from "./publications.component";

@Component({
  selector: "app-member-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, MemberHeaderComponent, MemberPublicationsComponent],
  template: `
    @let shown = profile();
    <app-breadcrumb [trail]="[{ label: language().members, link: '/members' }, { label: shown.name }]" />
    <app-member-header [profile]="shown" />
    @if (shown.member.bio) {
      <section>
        <h2>{{ language().profileText.profile }}</h2>
        <p>{{ shown.member.bio }}</p>
      </section>
    }
    @if (shown.publications.length) {
      <app-member-publications [publications]="shown.publications" [memberId]="shown.member.id" [page]="pageNumber()" />
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 24px var(--page-gutter) 64px;
      background: #ffffff;

      @media (min-width: 961px) {
        padding-bottom: 96px;
      }
    }

    :host > * {
      max-width: 820px;
    }

    app-member-header {
      margin-top: 32px;
    }

    section {
      margin-top: 32px;
    }

    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: var(--ink);
    }

    p {
      max-width: 68ch;
      margin: 12px 0 0;
      font-size: 16px;
      line-height: 1.65;
      color: var(--ink);
      white-space: pre-line;
      text-wrap: pretty;
    }

    app-member-publications {
      margin-top: 48px;
    }
  `,
})
export default class MemberPageComponent {
  private readonly seo = inject(SeoService);
  protected readonly language = inject(SessionService).language;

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
        affiliation: { "@type": "ResearchOrganization", name: "GMCAN", url: GLOBAL.appUrl },
      });
    });
  }
}
