import { describe, expect, test } from "bun:test";

import { distinctSlugs, freeSlug, slugify } from "../lib/slug.js";

describe("slugs", () => {
  test("a slug drops accents, case and punctuation", () => {
    expect(slugify("  Taller de DFT: ¿Qué es la Teoría?  ")).toBe("taller-de-dft-que-es-la-teoria");
    expect(slugify("Ñandú & Cía.")).toBe("nandu-cia");
  });

  test("a text with no letters or digits becomes item", () => {
    expect(slugify("¡¿—?!")).toBe("item");
  });

  test("a long slug keeps the whole words that fit in 80 characters", () => {
    const title = "Introducción a los métodos de modelado computacional en ciencia de los materiales";
    expect(slugify(title)).toBe("introduccion-a-los-metodos-de-modelado-computacional-en-ciencia-de-los");
    expect(slugify(`${"a".repeat(79)} b`)).toBe("a".repeat(79));
  });

  test("a first word longer than 80 characters is cut mid-word", () => {
    expect(slugify(`${"a".repeat(90)} b`)).toBe("a".repeat(80));
  });

  test("a taken slug takes the first free numeric suffix", () => {
    expect(freeSlug("taller", new Set())).toBe("taller");
    expect(freeSlug("taller", new Set(["taller", "taller-2"]))).toBe("taller-3");
  });

  test("repeated texts get distinct slugs in order", () => {
    expect(distinctSlugs(["Taller", "taller", "Otro", "TALLER"])).toEqual(["taller", "taller-2", "otro", "taller-3"]);
  });
});
