-- A draft may leave text blank, so "news_translation" loses its blank checks. The API requires every text once the
-- news leaves draft. "bodyText" is the body without its HTML, for the search index.

DROP TRIGGER news_translation_fts_ai;

DROP TRIGGER news_translation_fts_au;

DROP TRIGGER news_translation_fts_ad;

DROP TRIGGER news_fts_news_au;

DROP TRIGGER news_fts_member_au;

DROP TRIGGER news_fts_news_kind_translation_au;

DROP TABLE news_fts;

CREATE TABLE "news_translation_copy" AS SELECT * FROM "news_translation";

DROP TABLE "news_translation";

CREATE TABLE "news_translation" ("newsId" integer not null references "news" ("id") on delete cascade, "locale" text not null references "locale" ("code") on delete restrict, "title" text not null, "summary" text not null, "body" text not null, "bodyText" text not null, constraint "news_translation_pk" primary key ("newsId", "locale"));

INSERT INTO "news_translation" ("newsId", "locale", "title", "summary", "body", "bodyText")
WITH RECURSIVE stripped ("newsId", "locale", "text") AS (
  SELECT "newsId", "locale", "body" FROM "news_translation_copy"
  UNION ALL
  SELECT
    "newsId",
    "locale",
    substr("text", 1, instr("text", '<') - 1) || ' ' || substr("text", instr("text", '<') + instr(substr("text", instr("text", '<')), '>'))
  FROM stripped
  WHERE instr(substr("text", instr("text", '<')), '>') > 0 AND instr("text", '<') > 0
)
SELECT
  c."newsId",
  c."locale",
  c."title",
  c."summary",
  c."body",
  trim(replace(replace(replace(replace(replace(replace(s."text", '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'))
FROM "news_translation_copy" c
JOIN stripped s ON s."newsId" = c."newsId" AND s."locale" = c."locale"
WHERE instr(s."text", '<') = 0 OR instr(substr(s."text", instr(s."text", '<')), '>') = 0;

DROP TABLE "news_translation_copy";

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

  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.title,
    t.summary,
    t.bodyText,
    m.firstName || ' ' || m.lastName || ' ' || COALESCE(m.maternalName, ''),
    k.name,
    t.newsId,
    t.locale
  FROM news_translation t
  JOIN news n ON n.id = t.newsId
  LEFT JOIN member m ON m.id = n.authorId
  LEFT JOIN news_kind_translation k ON k.newsKindCode = n.newsKindCode AND k.locale = t.locale;

CREATE TRIGGER news_translation_fts_ai AFTER INSERT ON news_translation BEGIN
  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.title,
    t.summary,
    t.bodyText,
    m.firstName || ' ' || m.lastName || ' ' || COALESCE(m.maternalName, ''),
    k.name,
    t.newsId,
    t.locale
  FROM news_translation t
  JOIN news n ON n.id = t.newsId
  LEFT JOIN member m ON m.id = n.authorId
  LEFT JOIN news_kind_translation k ON k.newsKindCode = n.newsKindCode AND k.locale = t.locale
  WHERE t.newsId = NEW.newsId AND t.locale = NEW.locale;
END;

CREATE TRIGGER news_translation_fts_au
AFTER UPDATE OF newsId, locale, title, summary, bodyText ON news_translation BEGIN
  DELETE FROM news_fts WHERE newsId = OLD.newsId AND locale = OLD.locale;
  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.title,
    t.summary,
    t.bodyText,
    m.firstName || ' ' || m.lastName || ' ' || COALESCE(m.maternalName, ''),
    k.name,
    t.newsId,
    t.locale
  FROM news_translation t
  JOIN news n ON n.id = t.newsId
  LEFT JOIN member m ON m.id = n.authorId
  LEFT JOIN news_kind_translation k ON k.newsKindCode = n.newsKindCode AND k.locale = t.locale
  WHERE t.newsId = NEW.newsId AND t.locale = NEW.locale;
END;

CREATE TRIGGER news_translation_fts_ad AFTER DELETE ON news_translation BEGIN
  DELETE FROM news_fts WHERE newsId = OLD.newsId AND locale = OLD.locale;
END;

CREATE TRIGGER news_fts_news_au AFTER UPDATE OF authorId, newsKindCode ON news
WHEN OLD.authorId IS NOT NEW.authorId OR OLD.newsKindCode IS NOT NEW.newsKindCode
BEGIN
  DELETE FROM news_fts WHERE newsId = NEW.id;
  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.title,
    t.summary,
    t.bodyText,
    m.firstName || ' ' || m.lastName || ' ' || COALESCE(m.maternalName, ''),
    k.name,
    t.newsId,
    t.locale
  FROM news_translation t
  JOIN news n ON n.id = t.newsId
  LEFT JOIN member m ON m.id = n.authorId
  LEFT JOIN news_kind_translation k ON k.newsKindCode = n.newsKindCode AND k.locale = t.locale
  WHERE t.newsId = NEW.id;
END;

CREATE TRIGGER news_fts_member_au AFTER UPDATE OF firstName, lastName, maternalName ON member
WHEN OLD.firstName IS NOT NEW.firstName
  OR OLD.lastName IS NOT NEW.lastName
  OR OLD.maternalName IS NOT NEW.maternalName
BEGIN
  DELETE FROM news_fts WHERE newsId IN (SELECT id FROM news WHERE authorId = NEW.id);
  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.title,
    t.summary,
    t.bodyText,
    m.firstName || ' ' || m.lastName || ' ' || COALESCE(m.maternalName, ''),
    k.name,
    t.newsId,
    t.locale
  FROM news_translation t
  JOIN news n ON n.id = t.newsId
  LEFT JOIN member m ON m.id = n.authorId
  LEFT JOIN news_kind_translation k ON k.newsKindCode = n.newsKindCode AND k.locale = t.locale
  WHERE n.authorId = NEW.id;
END;

CREATE TRIGGER news_fts_news_kind_translation_au
AFTER UPDATE OF newsKindCode, locale, name ON news_kind_translation BEGIN
  DELETE FROM news_fts
  WHERE locale IN (OLD.locale, NEW.locale)
    AND newsId IN (SELECT id FROM news WHERE newsKindCode IN (OLD.newsKindCode, NEW.newsKindCode));
  INSERT INTO news_fts (title, summary, bodyText, authorName, kindName, newsId, locale)
  SELECT
    t.title,
    t.summary,
    t.bodyText,
    m.firstName || ' ' || m.lastName || ' ' || COALESCE(m.maternalName, ''),
    k.name,
    t.newsId,
    t.locale
  FROM news_translation t
  JOIN news n ON n.id = t.newsId
  LEFT JOIN member m ON m.id = n.authorId
  LEFT JOIN news_kind_translation k ON k.newsKindCode = n.newsKindCode AND k.locale = t.locale
  WHERE t.locale IN (OLD.locale, NEW.locale) AND n.newsKindCode IN (OLD.newsKindCode, NEW.newsKindCode);
END;
