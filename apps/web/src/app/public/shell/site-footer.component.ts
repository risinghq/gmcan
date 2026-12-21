import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { AnalyticsService } from "@app/analytics/analytics.service";
import { LogoMarkComponent } from "@app/shared/components/logo-mark.component";
import type { PublicGroup } from "@gmcan/contracts/public";

import { CampusMapComponent } from "./campus-map.component";

@Component({
  selector: "app-site-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampusMapComponent, LogoMarkComponent],
  templateUrl: "./site-footer.component.html",
  styleUrl: "./site-footer.component.scss",
})
export class SiteFooterComponent {
  readonly group = input.required<PublicGroup>();

  protected readonly analytics = inject(AnalyticsService);
  readonly year = new Date().getFullYear();

  readonly phoneHref = computed(() => `tel:${this.group().phone.replace(/[^\d+]/g, "")}`);
}
