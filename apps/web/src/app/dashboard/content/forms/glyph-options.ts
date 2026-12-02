import { LINE_GLYPHS, type LineGlyph, METHOD_GLYPHS, type MethodGlyph, type TopicGlyph } from "@gmcan/contracts/public";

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

export const LINE_GLYPH_OPTIONS = options<LineGlyph>(LINE_GLYPHS);
export const METHOD_GLYPH_OPTIONS = options<MethodGlyph>(METHOD_GLYPHS);
