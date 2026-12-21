PRAGMA defer_foreign_keys = on;

-- Dropping "thesis_kind" cascades to its translations, so they wait in a copy.
CREATE TABLE "thesis_kind_translation_copy" AS SELECT * FROM "thesis_kind_translation";

DROP TABLE "thesis_kind";

CREATE TABLE "thesis_kind" ("code" text not null primary key, constraint "thesis_kind_code_check" check (code in ('phd','masters','undergraduate')));

INSERT INTO "thesis_kind" ("code") VALUES ('phd'), ('masters'), ('undergraduate');

INSERT INTO "thesis_kind_translation" SELECT * FROM "thesis_kind_translation_copy";

DROP TABLE "thesis_kind_translation_copy";

INSERT INTO "thesis_kind_translation" ("thesisKindCode", "locale", "name")
SELECT 'undergraduate', "code", CASE "code" WHEN 'es' THEN 'Pregrado' ELSE 'Undergraduate' END FROM "locale";
