/**
 * Runs the CSS animations under `host` that the `playing` class turns on. Stopping lets each animation finish its
 * current cycle so the drawing comes to rest instead of snapping back; playing again before that resumes the loop
 * without restarting it.
 */
export class GlyphMotion {
  private run = 0;

  constructor(private readonly host: HTMLElement) {}

  play(): void {
    this.run++;
    if (this.host.classList.contains("playing")) {
      for (const animation of this.animations()) animation.effect?.updateTiming({ iterations: Infinity });
      return;
    }
    this.host.classList.add("playing");
  }

  async settle(): Promise<void> {
    const run = ++this.run;
    const animations = this.animations();
    for (const animation of animations) {
      const cycle = animation.effect?.getComputedTiming().currentIteration ?? 0;
      animation.effect?.updateTiming({ iterations: Math.floor(cycle) + 1 });
    }

    await Promise.allSettled(animations.map((animation) => animation.finished));
    if (run === this.run) this.host.classList.remove("playing");
  }

  private animations(): Animation[] {
    return this.host.getAnimations?.({ subtree: true }) ?? [];
  }
}

/** Plays the drawing on its entrance and on hover or focus of its trigger, and returns the cleanup. */
export function animateGlyph(host: HTMLElement): () => void {
  const motion = new GlyphMotion(host);
  const trigger = host.closest<HTMLElement>("[data-glyph-trigger]") ?? host;
  const stopHover = listenForHover(trigger, motion);
  const stopEntrance = playOnEntrance(host, motion);
  return () => {
    stopHover();
    stopEntrance();
  };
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
