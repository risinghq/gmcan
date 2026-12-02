import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AvatarComponent } from "@app/shared/components/avatar.component";
import { LookupService } from "@app/shared/services/lookup.service";
import type { PublicMember } from "@gmcan/contracts/public";

@Component({
  selector: "app-member-row",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvatarComponent, RouterLink],
  template: `
    <a [routerLink]="['/members', member().slug]">
      <app-avatar [src]="member().photoUrl" [name]="name()" />
      <span class="name">{{ name() }}</span>
    </a>
  `,
  styles: `
    :host {
      display: block;
    }

    a {
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 48px;
      color: var(--ink);
      text-decoration: none;
    }

    app-avatar {
      width: 48px;
      height: 48px;
    }

    .name {
      min-width: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.35;
      text-wrap: pretty;
    }

    a:hover .name {
      color: var(--green-dark);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  `,
})
export class MemberRowComponent {
  private readonly lookup = inject(LookupService);

  readonly member = input.required<PublicMember>();

  protected readonly name = computed(() => this.lookup.memberName(this.member()));
}
