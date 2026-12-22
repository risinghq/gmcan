import { describe, expect, it } from "vitest";

import { highlight } from "./highlight";

describe("highlight", () => {
  it("marks every match regardless of case", () => {
    expect(highlight("Grafeno y más GRAFENO", "grafeno")).toEqual([
      { text: "Grafeno", match: true },
      { text: " y más ", match: false },
      { text: "GRAFENO", match: true },
    ]);
  });

  it("matches across accents and keeps the original letters", () => {
    expect(highlight("Computación cuántica", "computacion")).toEqual([
      { text: "Computación", match: true },
      { text: " cuántica", match: false },
    ]);
  });

  it("marks a dash for a hyphen and keeps the original dash", () => {
    expect(highlight("Nanoaleaciones Cu–Ag", "cu-ag")).toEqual([
      { text: "Nanoaleaciones ", match: false },
      { text: "Cu–Ag", match: true },
    ]);
  });

  it("leaves the text whole for a blank query or no match", () => {
    expect(highlight("Grafeno", "  ")).toEqual([{ text: "Grafeno", match: false }]);
    expect(highlight("Grafeno", "silicio")).toEqual([{ text: "Grafeno", match: false }]);
  });
});
