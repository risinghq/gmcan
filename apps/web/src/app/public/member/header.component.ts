import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AvatarComponent } from "@app/shared/components/avatar.component";

import type { MemberProfile } from "./data";

@Component({
  selector: "app-member-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvatarComponent, RouterLink],
  template: `
    @let shown = profile();
    <app-avatar [src]="shown.member.photoUrl" [name]="shown.name" loading="eager" />
    <div>
      <h1>{{ shown.name }}</h1>
      <p>
        @if (shown.member.former) {
          <span i18n>Miembro antiguo</span>
        }
        @if (shown.typeName) {
          <span>{{ shown.typeName }}</span>
        }
        @for (line of shown.lines; track line.id) {
          <a routerLink="/about/research-lines" [fragment]="'line-' + line.id">{{ line.name }}</a>
        }
      </p>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 20px 28px;
      padding-bottom: 32px;
      border-bottom: 1px solid var(--rule);
    }

    app-avatar {
      width: 96px;
      height: 96px;
    }

    div {
      flex: 1 1 300px;
    }

    h1 {
      margin: 0;
      font-size: clamp(28px, 3.2vw, 40px);
      font-weight: 600;
      line-height: 1.15;
      color: var(--ink);
      text-wrap: balance;
    }

    p {
      margin: 8px 0 0;
      font-size: 17px;
      color: var(--text-2);
    }

    p > * + *::before {
      content: " · ";
      color: var(--text-2);
    }

    a {
      color: var(--green-dark);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }
  `,
})
export class MemberHeaderComponent {
  readonly profile = input.required<MemberProfile>();
}
