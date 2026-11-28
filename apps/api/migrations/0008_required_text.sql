PRAGMA defer_foreign_keys = true;

UPDATE "member" SET "prefixCode" = NULL WHERE "prefixCode" = 'none';

CREATE TABLE "prefix_new" ("code" text not null primary key, "label" text not null, constraint "prefix_code_check" check (code in ('dr','dra','mg','lic','bach','ing')));
INSERT INTO "prefix_new" ("code", "label") SELECT "code", "label" FROM "prefix" WHERE "code" <> 'none';
DROP TABLE "prefix";
ALTER TABLE "prefix_new" RENAME TO "prefix";

CREATE TABLE "event_translation_new" ("eventId" integer not null references "event" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "name" text not null check (trim("name") <> ''), "city" text not null check (trim("city") <> ''), "country" text not null check (trim("country") <> ''), constraint "event_translation_pk" primary key ("eventId", "locale"));
INSERT INTO "event_translation_new" ("eventId", "locale", "name", "city", "country") SELECT "eventId", "locale", "name", "city", "country" FROM "event_translation";
DROP TABLE "event_translation";
ALTER TABLE "event_translation_new" RENAME TO "event_translation";

CREATE TABLE "research_group_translation_new" ("groupId" integer not null references "research_group" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "summary" text not null check (trim("summary") <> ''), "facilities" text not null check (trim("facilities") <> ''), "futureWork" text not null check (trim("futureWork") <> ''), "publicationsSection" text not null check (trim("publicationsSection") <> ''), "projectsSection" text not null check (trim("projectsSection") <> ''), constraint "research_group_translation_pk" primary key ("groupId", "locale"));
INSERT INTO "research_group_translation_new" ("groupId", "locale", "summary", "facilities", "futureWork", "publicationsSection", "projectsSection") SELECT "groupId", "locale", "summary", "facilities", "futureWork", "publicationsSection", "projectsSection" FROM "research_group_translation";
DROP TABLE "research_group_translation";
ALTER TABLE "research_group_translation_new" RENAME TO "research_group_translation";

CREATE TABLE "member_translation_new" ("memberId" integer not null references "member" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "bio" text not null check (trim("bio") <> ''), constraint "member_translation_pk" primary key ("memberId", "locale"));
INSERT INTO "member_translation_new" ("memberId", "locale", "bio")
SELECT t."memberId", t."locale", coalesce(nullif(trim(t."bio"), ''), CASE t."locale" WHEN 'es' THEN CASE m."memberTypeCode"
    WHEN 'collaborator' THEN 'Colabora con las líneas de investigación del GMCAN.'
    WHEN 'phd_student' THEN 'Estudiante de doctorado en el GMCAN.'
    WHEN 'master_student' THEN 'Estudiante de maestría en el GMCAN.'
    WHEN 'undergraduate_student' THEN 'Estudiante de pregrado en el GMCAN.'
    ELSE 'Miembro del equipo de investigación del GMCAN.' END
  ELSE CASE m."memberTypeCode"
    WHEN 'collaborator' THEN 'Collaborates on the research lines of GMCAN.'
    WHEN 'phd_student' THEN 'PhD student at GMCAN.'
    WHEN 'master_student' THEN 'Master''s student at GMCAN.'
    WHEN 'undergraduate_student' THEN 'Undergraduate student at GMCAN.'
    ELSE 'Member of the GMCAN research team.' END END)
FROM "member_translation" t JOIN "member" m ON m."id" = t."memberId";
DROP TABLE "member_translation";
ALTER TABLE "member_translation_new" RENAME TO "member_translation";

CREATE TABLE "research_line_translation_new" ("researchLineId" integer not null references "research_line" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "name" text not null check (trim("name") <> ''), "description" text not null check (trim("description") <> ''), constraint "research_line_translation_pk" primary key ("researchLineId", "locale"));
INSERT INTO "research_line_translation_new" ("researchLineId", "locale", "name", "description") SELECT "researchLineId", "locale", "name", "description" FROM "research_line_translation";
DROP TABLE "research_line_translation";
ALTER TABLE "research_line_translation_new" RENAME TO "research_line_translation";

CREATE TABLE "method_translation_new" ("methodId" integer not null references "method" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "name" text not null check (trim("name") <> ''), "description" text not null check (trim("description") <> ''), constraint "method_translation_pk" primary key ("methodId", "locale"));
INSERT INTO "method_translation_new" ("methodId", "locale", "name", "description") SELECT "methodId", "locale", "name", "description" FROM "method_translation";
DROP TABLE "method_translation";
ALTER TABLE "method_translation_new" RENAME TO "method_translation";

CREATE TABLE "software_translation_new" ("softwareId" integer not null references "software" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "name" text not null check (trim("name") <> ''), "description" text not null check (trim("description") <> ''), constraint "software_translation_pk" primary key ("softwareId", "locale"));
INSERT INTO "software_translation_new" ("softwareId", "locale", "name", "description") SELECT "softwareId", "locale", "name", "description" FROM "software_translation";
DROP TABLE "software_translation";
ALTER TABLE "software_translation_new" RENAME TO "software_translation";

CREATE TABLE "equipment_new" ("id" integer not null primary key autoincrement, "groupId" integer not null references "research_group" ("id") on delete cascade, "name" text not null check (trim("name") <> ''), "cpu" text not null check (trim("cpu") <> ''), "gpu" text check (trim("gpu") <> ''), "ram" text not null check (trim("ram") <> ''), "storage" text not null check (trim("storage") <> ''), "createdAt" text not null, "updatedAt" text not null);
INSERT INTO "equipment_new" ("id", "groupId", "name", "cpu", "gpu", "ram", "storage", "createdAt", "updatedAt") SELECT "id", "groupId", "name", "cpu", nullif(trim("gpu"), ''), "ram", "storage", "createdAt", "updatedAt" FROM "equipment";
DROP TABLE "equipment";
ALTER TABLE "equipment_new" RENAME TO "equipment";

CREATE TABLE "publication_translation_new" ("publicationId" integer not null references "publication" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "title" text not null check (trim("title") <> ''), "abstract" text not null check (trim("abstract") <> ''), constraint "publication_translation_pk" primary key ("publicationId", "locale"));
INSERT INTO "publication_translation_new" ("publicationId", "locale", "title", "abstract") SELECT "publicationId", "locale", "title", "abstract" FROM "publication_translation";
DROP TABLE "publication_translation";
ALTER TABLE "publication_translation_new" RENAME TO "publication_translation";

CREATE TABLE "journal_article_new" ("publicationId" integer not null primary key references "publication" ("id") on delete cascade, "journalId" integer not null references "journal" ("id") on delete restrict, "issue" integer not null check ("issue" > 0));
INSERT INTO "journal_article_new" ("publicationId", "journalId", "issue") SELECT "publicationId", "journalId", "issue" FROM "journal_article";
DROP TABLE "journal_article";
ALTER TABLE "journal_article_new" RENAME TO "journal_article";

ALTER TABLE "research_group" ADD COLUMN "address_new" text NOT NULL DEFAULT '';
ALTER TABLE "research_group" ADD COLUMN "email_new" text NOT NULL DEFAULT '';
ALTER TABLE "research_group" ADD COLUMN "phone_new" text NOT NULL DEFAULT '';
UPDATE "research_group" SET "address_new" = "address", "email_new" = "email", "phone_new" = "phone";
ALTER TABLE "research_group" DROP COLUMN "address";
ALTER TABLE "research_group" DROP COLUMN "email";
ALTER TABLE "research_group" DROP COLUMN "phone";
ALTER TABLE "research_group" RENAME COLUMN "address_new" TO "address";
ALTER TABLE "research_group" RENAME COLUMN "email_new" TO "email";
ALTER TABLE "research_group" RENAME COLUMN "phone_new" TO "phone";
