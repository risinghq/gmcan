import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { LINE_GLYPHS, type LineGlyph, type TopicGlyph } from "@gmcan/contracts/public";

const LINE_SET: ReadonlySet<TopicGlyph> = new Set<LineGlyph>(LINE_GLYPHS);
const MONTE_CARLO_FILLED = new Set([1, 4, 6, 9, 10, 13, 15, 18, 20, 23, 26, 28, 31]);
const MONTE_CARLO_CELLS = Array.from({ length: 32 }, (_, i) => ({
  x: 13 + (i % 8) * 10,
  y: 13 + Math.floor(i / 8) * 10,
  filled: MONTE_CARLO_FILLED.has(i),
}));

@Component({
  selector: "app-topic-glyph",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./topic-glyph.component.html",
  styleUrl: "./topic-glyph.component.scss",
})
export class TopicGlyphComponent {
  readonly glyph = input.required<TopicGlyph>();

  protected readonly cells = MONTE_CARLO_CELLS;
  protected readonly viewBox = computed(() => (LINE_SET.has(this.glyph()) ? "0 0 48 48" : "0 0 96 56"));
}
