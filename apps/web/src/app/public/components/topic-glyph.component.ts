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
import { LINE_GLYPHS, type LineGlyph, type TopicGlyph } from "@gmcan/contracts/public";

const LINE_SET: ReadonlySet<TopicGlyph> = new Set<LineGlyph>(LINE_GLYPHS);
const MONTE_CARLO_FILLED = new Set([1, 4, 6, 9, 10, 13, 15, 18, 20, 23, 26, 28, 31]);
const MONTE_CARLO_CELLS = Array.from({ length: 32 }, (_, i) => ({
  x: 13 + (i % 8) * 10,
  y: 13 + Math.floor(i / 8) * 10,
  filled: MONTE_CARLO_FILLED.has(i),
}));

/** Plays its motion once when it scrolls into view; a hovered or focused `.surface-card` around it loops the motion. */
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
    let observer: IntersectionObserver | undefined;

    afterNextRender(() => {
      if (typeof IntersectionObserver === "undefined") return;

      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer?.disconnect();
          void playEntrance(host);
        },
        { threshold: 0.6 },
      );
      observer.observe(host);
    });

    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

async function playEntrance(host: HTMLElement): Promise<void> {
  host.classList.add("entering");
  const running = host.getAnimations?.({ subtree: true }) ?? [];
  await Promise.allSettled(running.map((animation) => animation.finished));
  host.classList.remove("entering");
}
