import { LINE_GLYPHS, METHOD_GLYPHS } from "@gmcan/contracts/codes";
import type { LineGlyph, MethodGlyph, TopicGlyph } from "@gmcan/contracts/public";

const GLYPH_LABELS: Record<TopicGlyph, string> = {
  nanoparticles: "Nanopartículas",
  hexagonal: "Red hexagonal",
  magnetism: "Momentos magnéticos",
  "molecular-dynamics": "Partículas en movimiento",
  "density-functional": "Densidad electrónica",
  "monte-carlo": "Red de espines aleatoria",
  "spin-dynamics": "Precesión de espín",
};

export interface GlyphOption<Glyph extends TopicGlyph> {
  value: Glyph;
  label: string;
}

function options<Glyph extends TopicGlyph>(glyphs: readonly Glyph[]): GlyphOption<Glyph>[] {
  return glyphs.map((value) => ({ value, label: GLYPH_LABELS[value] }));
}

/** A native select holds text, so "Sin figura" is the empty string until the form is sent. */
export function glyphOf<Glyph extends TopicGlyph>(choices: readonly GlyphOption<Glyph>[], value: string): Glyph | null {
  return choices.find((choice) => choice.value === value)?.value ?? null;
}

export const LINE_GLYPH_OPTIONS = options<LineGlyph>(LINE_GLYPHS);
export const METHOD_GLYPH_OPTIONS = options<MethodGlyph>(METHOD_GLYPHS);
