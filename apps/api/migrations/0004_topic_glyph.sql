ALTER TABLE "research_line" ADD COLUMN "glyph" text check ("glyph" in ('nanoparticles', 'hexagonal', 'magnetism'));

ALTER TABLE "method" ADD COLUMN "glyph" text check ("glyph" in ('molecular-dynamics', 'density-functional', 'monte-carlo', 'spin-dynamics'));

UPDATE "research_line" SET "glyph" = 'nanoparticles' WHERE "id" = 1;

UPDATE "research_line" SET "glyph" = 'hexagonal' WHERE "id" = 2;

UPDATE "research_line" SET "glyph" = 'magnetism' WHERE "id" = 3;

UPDATE "method" SET "glyph" = 'molecular-dynamics' WHERE "id" = 1;

UPDATE "method" SET "glyph" = 'density-functional' WHERE "id" = 2;

UPDATE "method" SET "glyph" = 'monte-carlo' WHERE "id" = 3;

UPDATE "method" SET "glyph" = 'spin-dynamics' WHERE "id" = 4;
