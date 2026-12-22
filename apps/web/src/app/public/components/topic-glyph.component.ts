import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
} from "@angular/core";
import { LINE_GLYPHS } from "@gmcan/contracts/codes";
import type { LineGlyph, TopicGlyph } from "@gmcan/contracts/public";

import { animateGlyph } from "./glyph-motion";

const LINE_SET: ReadonlySet<TopicGlyph> = new Set<LineGlyph>(LINE_GLYPHS);
const MONTE_CARLO_FILLED = new Set([1, 4, 6, 9, 10, 13, 15, 18, 20, 23, 26, 28, 31]);
const MONTE_CARLO_CELLS = Array.from({ length: 32 }, (_, i) => ({
  x: 13 + (i % 8) * 10,
  y: 13 + Math.floor(i / 8) * 10,
  filled: MONTE_CARLO_FILLED.has(i),
}));

/**
 * Plays its motion once when it scrolls into view, and loops it while a pointer hovers or focus sits inside the
 * nearest `[data-glyph-trigger]` ancestor.
 */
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

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => destroyRef.onDestroy(animateGlyph(host)));
  }
}
