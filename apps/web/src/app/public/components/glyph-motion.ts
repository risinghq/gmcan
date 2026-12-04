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
