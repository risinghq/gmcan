import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { animateGlyph } from "./glyph-motion";

type Report = (entries: Partial<IntersectionObserverEntry>[]) => void;

class FakeAnimation {
  iterations = Infinity;
  currentIteration = 0;
  private resolve!: () => void;
  readonly finished = new Promise<void>((resolve) => (this.resolve = resolve));
  readonly effect = {
    getComputedTiming: () => ({ currentIteration: this.currentIteration }),
    updateTiming: (timing: { iterations: number }) => (this.iterations = timing.iterations),
  };

  finish(): void {
    this.resolve();
  }
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve));

describe("animateGlyph", () => {
  let report: Report;
  let card: HTMLElement;
  let glyph: HTMLElement;
  let animation: FakeAnimation;
  let stop: () => void;

  const pointer = (type: string, pointerType = "mouse") =>
    card.dispatchEvent(Object.assign(new Event(type), { pointerType }));

  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: Report) {
          report = callback;
        }
        observe() {}
        disconnect() {}
      },
    );

    card = document.createElement("article");
    card.dataset["glyphTrigger"] = "";
    card.innerHTML = `<span></span><a href="#">Read</a>`;
    document.body.append(card);
    glyph = card.querySelector("span")!;

    animation = new FakeAnimation();
    glyph.getAnimations = () => [animation as unknown as Animation];
    stop = animateGlyph(glyph);
  });

  afterEach(() => {
    stop();
    card.remove();
    vi.unstubAllGlobals();
  });

  it("stays still until it scrolls into view", () => {
    report([{ isIntersecting: false }]);

    expect(glyph.classList).not.toContain("playing");
  });

  it("plays one cycle when it scrolls into view", async () => {
    report([{ isIntersecting: true }]);

    expect(glyph.classList).toContain("playing");
    expect(animation.iterations).toBe(1);

    animation.finish();
    await flush();
    expect(glyph.classList).not.toContain("playing");
  });

  it("loops while the card is hovered and finishes the current cycle on leave", async () => {
    pointer("pointerenter");
    expect(glyph.classList).toContain("playing");

    animation.currentIteration = 2.4;
    pointer("pointerleave");
    expect(animation.iterations).toBe(3);
    expect(glyph.classList).toContain("playing");

    animation.finish();
    await flush();
    expect(glyph.classList).not.toContain("playing");
  });

  it("keeps looping without restarting when the pointer returns before the cycle ends", async () => {
    pointer("pointerenter");
    pointer("pointerleave");
    pointer("pointerenter");

    expect(animation.iterations).toBe(Infinity);

    animation.finish();
    await flush();
    expect(glyph.classList).toContain("playing");
  });

  it("plays while focus is inside the card", async () => {
    card.querySelector("a")?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(glyph.classList).toContain("playing");

    card.querySelector("a")?.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body }));
    animation.finish();
    await flush();
    expect(glyph.classList).not.toContain("playing");
  });

  it("ignores touch, where a tap navigates", () => {
    pointer("pointerenter", "touch");

    expect(glyph.classList).not.toContain("playing");
  });
});
