import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TopicGlyphComponent } from "@app/public/components/topic-glyph.component";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import type { PublicMethod } from "@gmcan/contracts/public";

@Component({
  selector: "app-method-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink, TopicGlyphComponent],
  host: { "[id]": "'method-' + method().id", "data-glyph-trigger": "" },
  templateUrl: "./method-entry.component.html",
  styleUrl: "./method-entry.component.scss",
})
export class MethodEntryComponent {
  readonly method = input.required<PublicMethod>();

  protected readonly lineNames = computed(() =>
    this.method()
      .lines.map((line) => line.name)
      .join(" · "),
  );
}
