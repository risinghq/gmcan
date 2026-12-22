-- docs/database.md explains the conventions. A `translations` column holds one JSON object per locale.

CREATE TABLE "asset" (
  "id" integer not null primary key autoincrement,
  "storageKey" text not null unique,
  "fileName" text,
  "mimeDetected" text not null,
  "ext" text not null,
  "sizeBytes" integer not null check ("sizeBytes" >= 0),
  "sha256" text not null,
  "createdAt" text not null,
  "deletedAt" text
);

CREATE TABLE "research_group" (
  "id" integer not null primary key autoincrement,
  "slug" text not null unique check (trim("slug") <> ''),
  "shortName" text not null check (trim("shortName") <> ''),
  "fullName" text not null check (trim("fullName") <> ''),
  "address" text not null check (trim("address") <> ''),
  "email" text not null check (trim("email") <> ''),
  "phone" text not null check (trim("phone") <> ''),
  "headerAssetId" integer references "asset" ("id") on delete restrict,
  "footerAssetId" integer references "asset" ("id") on delete restrict,
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "about" (
  "id" integer not null primary key autoincrement,
  "groupId" integer not null references "research_group" ("id") on delete cascade,
  "photoAssetId" integer references "asset" ("id") on delete restrict,
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "equipment" (
  "id" integer not null primary key autoincrement,
  "groupId" integer not null references "research_group" ("id") on delete cascade,
  "name" text not null check (trim("name") <> ''),
  "cpu" text not null check (trim("cpu") <> ''),
  "gpu" text check (trim("gpu") <> ''),
  "ram" text not null check (trim("ram") <> ''),
  "storage" text not null check (trim("storage") <> ''),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "software" (
  "id" integer not null primary key autoincrement,
  "groupId" integer not null references "research_group" ("id") on delete cascade,
  "moreInfo" text check ("moreInfo" glob 'http://?*' or "moreInfo" glob 'https://?*'),
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "method" (
  "id" integer not null primary key autoincrement,
  "groupId" integer not null references "research_group" ("id") on delete cascade,
  "glyph" text check ("glyph" in ('molecular-dynamics', 'density-functional', 'monte-carlo', 'spin-dynamics')),
  "photoAssetId" integer references "asset" ("id") on delete restrict,
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "method_software" (
  "methodId" integer not null references "method" ("id") on delete cascade,
  "softwareId" integer not null references "software" ("id") on delete cascade,
  primary key ("methodId", "softwareId")
);

CREATE TABLE "research_line" (
  "id" integer not null primary key autoincrement,
  "groupId" integer not null references "research_group" ("id") on delete cascade,
  "glyph" text check ("glyph" in ('nanoparticles', 'hexagonal', 'magnetism')),
  "photoAssetId" integer references "asset" ("id") on delete restrict,
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "research_line_method" (
  "researchLineId" integer not null references "research_line" ("id") on delete cascade,
  "methodId" integer not null references "method" ("id") on delete cascade,
  primary key ("researchLineId", "methodId")
);

CREATE TABLE "member" (
  "id" integer not null primary key autoincrement,
  "slug" text not null unique check (trim("slug") <> ''),
  "dni" text not null unique check (trim("dni") <> ''),
  "email" text not null unique check (trim("email") <> ''),
  "passwordHash" text not null,
  "firstName" text not null check (trim("firstName") <> ''),
  "lastName" text not null check (trim("lastName") <> ''),
  "maternalName" text check (trim("maternalName") <> ''),
  "birthDate" text check ("birthDate" is date("birthDate")),
  "isActive" integer not null check ("isActive" in (0, 1)),
  "roleCode" text not null check ("roleCode" in ('administrator', 'researcher', 'visitor')),
  "memberTypeCode" text not null
    check ("memberTypeCode" in ('researcher', 'phd_student', 'master_student', 'undergraduate_student', 'collaborator')),
  "prefixCode" text check ("prefixCode" in ('dr', 'dra', 'mg', 'lic', 'bach', 'ing')),
  "genderCode" text check ("genderCode" in ('male', 'female')),
  "photoAssetId" integer references "asset" ("id") on delete restrict,
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "session" (
  "id" text not null primary key,
  "memberId" integer not null references "member" ("id") on delete cascade,
  "expiresAt" text not null,
  "lastActiveAt" text not null
);

CREATE TABLE "password_reset" (
  "tokenHash" text not null primary key,
  "memberId" integer not null unique references "member" ("id") on delete cascade,
  "expiresAt" text not null
);

CREATE TABLE "passkey" (
  "id" text not null primary key,
  "memberId" integer not null references "member" ("id") on delete cascade,
  "publicKey" text not null,
  "counter" integer not null,
  "transports" text not null,
  "createdAt" text not null,
  "lastUsedAt" text
);

CREATE TABLE "passkey_challenge" (
  "id" text not null primary key,
  "challenge" text not null,
  "memberId" integer references "member" ("id") on delete cascade,
  "expiresAt" text not null
);

CREATE TABLE "asset_audit" (
  "id" integer not null primary key autoincrement,
  "assetId" integer references "asset" ("id") on delete set null,
  "action" text not null check ("action" in ('upload', 'replace', 'soft_delete')),
  "actorId" integer references "member" ("id") on delete set null,
  "reason" text check (trim("reason") <> ''),
  "createdAt" text not null
);

CREATE TABLE "journal" (
  "id" integer not null primary key autoincrement,
  "name" text not null unique check (trim("name") <> '')
);

CREATE TABLE "university" (
  "id" integer not null primary key autoincrement,
  "translations" text not null check (json_valid("translations"))
);

CREATE TABLE "event" (
  "id" integer not null primary key autoincrement,
  "translations" text not null check (json_valid("translations"))
);

CREATE TABLE "publication" (
  "id" integer not null primary key autoincrement,
  "kindCode" text not null check ("kindCode" in ('journal_article', 'conference_paper', 'thesis')),
  "publishedAt" text not null check ("publishedAt" is date("publishedAt")),
  "doi" text check ("doi" glob '10.?*/?*' and instr("doi", ' ') = 0),
  "url" text check ("url" glob 'http://?*' or "url" glob 'https://?*'),
  "fileAssetId" integer references "asset" ("id") on delete restrict,
  "journalId" integer references "journal" ("id") on delete restrict,
  "issue" integer check ("issue" > 0),
  "eventId" integer references "event" ("id") on delete restrict,
  "universityId" integer references "university" ("id") on delete restrict,
  "thesisKindCode" text check ("thesisKindCode" in ('phd', 'masters', 'undergraduate')),
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null,
  -- Each kind fills its own columns and leaves the others null.
  constraint "publication_kind_columns" check (
    ("journalId" is not null) = ("kindCode" = 'journal_article')
    and ("issue" is not null) = ("kindCode" = 'journal_article')
    and ("eventId" is not null) = ("kindCode" = 'conference_paper')
    and ("universityId" is not null) = ("kindCode" = 'thesis')
    and ("thesisKindCode" is not null) = ("kindCode" = 'thesis')
  )
);

CREATE TABLE "publication_author" (
  "publicationId" integer not null references "publication" ("id") on delete cascade,
  "authorOrder" integer not null check ("authorOrder" > 0),
  "memberId" integer references "member" ("id") on delete restrict,
  "externalName" text check (trim("externalName") <> ''),
  primary key ("publicationId", "authorOrder"),
  constraint "publication_author_identity" check (("memberId" is null) <> ("externalName" is null))
);

CREATE TABLE "publication_research_line" (
  "publicationId" integer not null references "publication" ("id") on delete cascade,
  "researchLineId" integer not null references "research_line" ("id") on delete cascade,
  primary key ("publicationId", "researchLineId")
);

CREATE TABLE "funding_source" (
  "id" integer not null primary key autoincrement,
  "name" text not null unique check (trim("name") <> '')
);

CREATE TABLE "project" (
  "id" integer not null primary key autoincrement,
  "code" text not null unique check (trim("code") <> ''),
  "statusCode" text not null check ("statusCode" in ('planned', 'active', 'completed', 'archived')),
  "startDate" text not null check ("startDate" is date("startDate")),
  "endDate" text check ("endDate" is date("endDate")),
  "researchLineId" integer not null references "research_line" ("id") on delete restrict,
  -- Null means the project has no funding.
  "fundingSourceId" integer references "funding_source" ("id") on delete restrict,
  "fundedAmountMinor" integer not null default 0 check ("fundedAmountMinor" >= 0),
  "currencyCode" text not null check ("currencyCode" in ('pen', 'usd')),
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "project_member" (
  "projectId" integer not null references "project" ("id") on delete cascade,
  "memberId" integer not null references "member" ("id") on delete cascade,
  primary key ("projectId", "memberId")
);

CREATE TABLE "news_kind" (
  "id" integer not null primary key autoincrement,
  "translations" text not null check (json_valid("translations"))
);

CREATE TABLE "news" (
  "id" integer not null primary key autoincrement,
  "slug" text not null unique check (trim("slug") <> ''),
  "statusCode" text not null check ("statusCode" in ('draft', 'published', 'archived')),
  "publishedAt" text not null check ("publishedAt" is date("publishedAt")),
  "authorId" integer not null references "member" ("id") on delete restrict,
  "newsKindId" integer not null references "news_kind" ("id") on delete restrict,
  "photoAssetId" integer references "asset" ("id") on delete restrict,
  "translations" text not null check (json_valid("translations")),
  "createdAt" text not null,
  "updatedAt" text not null
);

CREATE TABLE "analytics" (
  "id" integer not null primary key check ("id" = 1),
  "cloudflare" text,
  "google" text,
  "clarity" text
);

CREATE TABLE "site_state" (
  "id" integer not null primary key check ("id" = 1),
  "contentVersion" text not null
);

INSERT INTO "site_state" ("id", "contentVersion") VALUES (1, lower(hex(randomblob(8))));

CREATE INDEX "member_active_type_idx" ON "member" ("isActive", "memberTypeCode");
CREATE INDEX "passkey_member_idx" ON "passkey" ("memberId");
CREATE INDEX "method_software_software_idx" ON "method_software" ("softwareId");
CREATE INDEX "research_line_method_method_idx" ON "research_line_method" ("methodId");
CREATE INDEX "publication_kind_published_idx" ON "publication" ("kindCode", "publishedAt");
CREATE INDEX "publication_author_member_idx" ON "publication_author" ("memberId");
CREATE INDEX "publication_research_line_line_idx" ON "publication_research_line" ("researchLineId");
CREATE INDEX "project_status_start_idx" ON "project" ("statusCode", "startDate");
CREATE INDEX "news_status_published_idx" ON "news" ("statusCode", "publishedAt");
CREATE INDEX "news_kind_published_idx" ON "news" ("newsKindId", "publishedAt");
-- Two categories with the same Spanish name could not be told apart in the news form.
CREATE UNIQUE INDEX "news_kind_name_idx" ON "news_kind" ("translations" ->> '$.es.name');

-- One row per news item and locale. The triggers below are its only writers.
CREATE VIRTUAL TABLE news_fts USING fts5(
  title,
  summary,
  bodyText,
  authorName,
  kindName,
  newsId UNINDEXED,
  locale UNINDEXED,
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TRIGGER news_fts_insert AFTER INSERT ON news BEGIN
  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.value ->> 'title',
    t.value ->> 'summary',
    t.value ->> 'bodyText',
    concat_ws(' ', m.firstName, m.lastName, m.maternalName),
    k.translations ->> ('$.' || t.key || '.name'),
    NEW.id,
    t.key
  FROM json_each(NEW.translations) t
  JOIN member m ON m.id = NEW.authorId
  JOIN news_kind k ON k.id = NEW.newsKindId;
END;

CREATE TRIGGER news_fts_update AFTER UPDATE OF authorId, newsKindId, translations ON news BEGIN
  DELETE FROM news_fts WHERE newsId = NEW.id;
  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.value ->> 'title',
    t.value ->> 'summary',
    t.value ->> 'bodyText',
    concat_ws(' ', m.firstName, m.lastName, m.maternalName),
    k.translations ->> ('$.' || t.key || '.name'),
    NEW.id,
    t.key
  FROM json_each(NEW.translations) t
  JOIN member m ON m.id = NEW.authorId
  JOIN news_kind k ON k.id = NEW.newsKindId;
END;

CREATE TRIGGER news_fts_delete AFTER DELETE ON news BEGIN
  DELETE FROM news_fts WHERE newsId = OLD.id;
END;

-- Setting authorId to itself fires news_fts_update, which reads the new name.
CREATE TRIGGER news_fts_member_rename AFTER UPDATE OF firstName, lastName, maternalName ON member
WHEN (OLD.firstName, OLD.lastName, OLD.maternalName) IS NOT (NEW.firstName, NEW.lastName, NEW.maternalName) BEGIN
  UPDATE news SET authorId = authorId WHERE authorId = NEW.id;
END;

CREATE TRIGGER news_fts_kind_rename AFTER UPDATE OF translations ON news_kind
WHEN OLD.translations IS NOT NEW.translations BEGIN
  UPDATE news SET newsKindId = newsKindId WHERE newsKindId = NEW.id;
END;
