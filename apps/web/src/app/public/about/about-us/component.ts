import { Component, inject, input, ChangeDetectionStrategy } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import { EmphasisPipe } from "@app/shared/utils/emphasis";
import type { PublicAbout } from "@gmcan/contracts/public";

@Component({
  selector: "app-about-us",
  templateUrl: "./component.html",
  styleUrl: "./component.scss",
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmphasisPipe],
})
export default class AboutUsComponent {
  private session = inject(SessionService);

  readonly language = this.session.language;
  readonly aboutus = input.required<PublicAbout>();
}
