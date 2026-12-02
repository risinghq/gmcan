import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { SessionService } from "@app/shared/services/session.service";

import type { MemberGroup } from "./data";
import { GroupNavComponent } from "./group-nav.component";
import { MemberGroupComponent } from "./member-group.component";

@Component({
  selector: "app-members-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, GroupNavComponent, MemberGroupComponent, PageHeaderComponent],
  template: `
    <app-breadcrumb [trail]="[{ label: language().members }]" />
    <app-page-header [heading]="language().members" [lead]="lead()" />
    <app-group-nav [groups]="groups()" />
    @for (group of groups(); track group.code) {
      <app-member-group [group]="group" />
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

    app-page-header {
      margin-top: 32px;
      padding-bottom: 0;
      border-bottom: 0;
    }

    app-group-nav {
      display: block;
      margin-top: 28px;
    }

    app-member-group {
      margin-top: 56px;
    }
  `,
})
export default class MembersPageComponent {
  protected readonly language = inject(SessionService).language;

  readonly groups = input.required<MemberGroup[]>();

  protected readonly lead = computed(() => {
    const language = this.language();
    const text = language.membersText;
    const total = this.groups().reduce((sum, group) => sum + group.members.length, 0);
    const noun = new Intl.PluralRules(language.locale).select(total) === "one" ? text.count.one : text.count.other;
    return `${total} ${noun}. ${text.thesisHint}`;
  });
}
