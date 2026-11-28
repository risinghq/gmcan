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

  test("a long slug is cut at 80 characters without a trailing dash", () => {
    const slug = slugify(`${"a".repeat(79)} b`);
    expect(slug).toBe("a".repeat(79));
  });

  test("a taken slug takes the first free numeric suffix", () => {
    expect(freeSlug("taller", new Set())).toBe("taller");
    expect(freeSlug("taller", new Set(["taller", "taller-2"]))).toBe("taller-3");
  });

  test("repeated texts get distinct slugs in order", () => {
    expect(distinctSlugs(["Taller", "taller", "Otro", "TALLER"])).toEqual(["taller", "taller-2", "otro", "taller-3"]);
  });
});
