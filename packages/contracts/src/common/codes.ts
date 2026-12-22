/** The fixed codes that public pages use at run time, apart from the schemas so that those pages load no zod. */

/** Four digits, as in the `year` filter of the news. */
export const YEAR_PATTERN = /^\d{4}$/;

export const APPLICANT_PROFILES = ["student", "researcher", "organization"] as const;

export const LINE_GLYPHS = ["nanoparticles", "hexagonal", "magnetism"] as const;
export const METHOD_GLYPHS = ["molecular-dynamics", "density-functional", "monte-carlo", "spin-dynamics"] as const;
