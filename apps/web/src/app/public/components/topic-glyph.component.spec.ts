import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TopicGlyphComponent } from "./topic-glyph.component";

type Report = (entries: Partial<IntersectionObserverEntry>[]) => void;

describe("TopicGlyphComponent", () => {
  let report: Report;
  let finish: () => void;
  let host: HTMLElement;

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

    const fixture = TestBed.createComponent(TopicGlyphComponent);
    fixture.componentRef.setInput("glyph", "spin-dynamics");
    host = fixture.nativeElement;

    const finished = new Promise<void>((resolve) => (finish = resolve));
    host.getAnimations = () => [{ finished } as unknown as Animation];

    await fixture.whenStable();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("stays still until it scrolls into view", () => {
    report([{ isIntersecting: false }]);

    expect(host.classList).not.toContain("entering");
  });

  it("plays its entrance once in view and clears it when the motion ends", async () => {
    report([{ isIntersecting: true }]);
    expect(host.classList).toContain("entering");

    finish();
    await Promise.resolve();
    await Promise.resolve();

    expect(host.classList).not.toContain("entering");
  });
});
