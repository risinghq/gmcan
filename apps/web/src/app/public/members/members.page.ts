import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { LatestNewsComponent } from "@app/public/components/latest-news.component";
import { PageHeaderComponent } from "@app/public/components/page-header.component";

import { FORMER_GROUP, type MemberGroup } from "./data";
import { GroupNavComponent } from "./group-nav.component";
import { MemberGroupComponent } from "./member-group.component";

@Component({
  selector: "app-members-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent, GroupNavComponent, LatestNewsComponent, MemberGroupComponent, PageHeaderComponent],
  template: `
    <app-breadcrumb [trail]="trail" />
    <app-page-header i18n-heading heading="Miembros" [lead]="lead()" />
    <app-group-nav [groups]="groups()" />
    @for (group of groups(); track group.code) {
      <app-member-group [group]="group" />
    }
    <app-latest-news />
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

    app-latest-news {
      margin-top: 72px;
    }
  `,
})
export default class MembersPage {
  protected readonly trail = [{ label: $localize`Miembros` }];

  readonly groups = input.required<MemberGroup[]>();

  protected readonly lead = computed(() => {
    const current = this.groups().filter((group) => group.code !== FORMER_GROUP);
    const total = current.reduce((sum, group) => sum + group.members.length, 0);
    const count =
      total === 1
        ? $localize`${total}:count: integrante`
        : $localize`${total}:count: investigadores, estudiantes y colaboradores`;
    return `${count}. ${$localize`Para proponer un tema de tesis, contacta a un investigador de la línea que te interese.`}`;
  });
}
