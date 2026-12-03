import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicMethod } from "@gmcan/contracts/public";

@Component({
  selector: "app-method-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink, TopicGlyphComponent],
  host: { "[id]": "'method-' + method().id" },
  templateUrl: "./method-entry.component.html",
  styleUrl: "./method-entry.component.scss",
})
export class MethodEntryComponent {
  protected readonly language = inject(SessionService).language;

  readonly method = input.required<PublicMethod>();

  protected readonly lineNames = computed(() =>
    this.method()
      .lines.map((line) => line.name)
      .join(" · "),
  );
}
