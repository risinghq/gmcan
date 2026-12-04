import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TopicGlyphComponent } from "./topic-glyph.component";

type Report = (entries: Partial<IntersectionObserverEntry>[]) => void;

@Component({
  imports: [TopicGlyphComponent],
  template: `<article data-glyph-trigger><app-topic-glyph glyph="spin-dynamics" /><a href="#">Read</a></article>`,
})
class CardHost {}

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

describe("TopicGlyphComponent", () => {
  let report: Report;
  let card: HTMLElement;
  let glyph: HTMLElement;
  let animation: FakeAnimation;

  const pointer = (type: string, pointerType = "mouse") =>
    card.dispatchEvent(Object.assign(new Event(type), { pointerType }));

  beforeEach(async () => {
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

    const fixture = TestBed.createComponent(CardHost);
    await fixture.whenStable();
    card = fixture.nativeElement.querySelector("article");
    glyph = fixture.nativeElement.querySelector("app-topic-glyph");

    animation = new FakeAnimation();
    glyph.getAnimations = () => [animation as unknown as Animation];
  });

  afterEach(() => vi.unstubAllGlobals());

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
