import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { MemberRowComponent } from "@app/shared/components/member-row.component";

import type { MemberGroup } from "./data";

@Component({
  selector: "app-member-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MemberRowComponent],
  template: `
    @let section = group();
    <h2 [id]="section.code">
      {{ section.name }}
      <span class="count">{{ section.members.length }}</span>
    </h2>
    <ul>
      @for (member of section.members; track member.id) {
        <li><app-member-row [member]="member" /></li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }

    h2 {
      display: flex;
      align-items: baseline;
      gap: 12px;
      margin: 0;
      padding-bottom: 12px;
      border-bottom: 2px solid var(--ink);
      font-size: clamp(20px, 2vw, 22px);
      font-weight: 600;
      line-height: 1.3;
      color: var(--ink);
      scroll-margin-top: 140px;
    }

    .count {
      font-size: 13px;
      font-weight: 400;
      color: var(--text-3);
      font-variant-numeric: tabular-nums;
    }

    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
      column-gap: 24px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding: 14px 0;
      border-bottom: 1px solid var(--rule);
    }
  `,
})
export class MemberGroupComponent {
  readonly group = input.required<MemberGroup>();
}
