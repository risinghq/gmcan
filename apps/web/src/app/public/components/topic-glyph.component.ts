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

import { GlyphMotion } from "./glyph-motion";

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
    const motion = new GlyphMotion(host);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const trigger = host.closest<HTMLElement>("[data-glyph-trigger]") ?? host;
      const stopHover = listenForHover(trigger, motion);
      const stopEntrance = playOnEntrance(host, motion);
      destroyRef.onDestroy(() => {
        stopHover();
        stopEntrance();
      });
    });
  }
}

function playOnEntrance(host: HTMLElement, motion: GlyphMotion): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      motion.play();
      void motion.settle();
    },
    { threshold: 0.6 },
  );
  observer.observe(host);
  return () => observer.disconnect();
}

/** A tap on touch navigates, so only a mouse or pen hover plays the motion. */
function listenForHover(trigger: HTMLElement, motion: GlyphMotion): () => void {
  const enter = (event: PointerEvent) => {
    if (event.pointerType !== "touch") motion.play();
  };
  const leave = (event: PointerEvent) => {
    if (event.pointerType !== "touch") void motion.settle();
  };
  const focusIn = () => motion.play();
  const focusOut = (event: FocusEvent) => {
    if (!trigger.contains(event.relatedTarget as Node | null)) void motion.settle();
  };

  trigger.addEventListener("pointerenter", enter);
  trigger.addEventListener("pointerleave", leave);
  trigger.addEventListener("focusin", focusIn);
  trigger.addEventListener("focusout", focusOut);
  return () => {
    trigger.removeEventListener("pointerenter", enter);
    trigger.removeEventListener("pointerleave", leave);
    trigger.removeEventListener("focusin", focusIn);
    trigger.removeEventListener("focusout", focusOut);
  };
}
