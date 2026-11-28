import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { LogoMarkComponent } from "@app/shared/components/logo-mark.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicGroup } from "@gmcan/contracts/public";

const DIRECTIONS_URL =
  "https://www.google.com/maps/search/?api=1&query=Facultad%20de%20Ciencias%20F%C3%ADsicas%20UNMSM";

@Component({
  selector: "app-site-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LogoMarkComponent],
  templateUrl: "./site-footer.component.html",
  styleUrl: "./site-footer.component.scss",
})
export class SiteFooterComponent {
  readonly group = input.required<PublicGroup>();

  readonly text = inject(SessionService).language;
  readonly directionsUrl = DIRECTIONS_URL;
  readonly year = new Date().getFullYear();

  readonly phoneHref = computed(() => `tel:${this.group().phone.replace(/[^\d+]/g, "")}`);
}
