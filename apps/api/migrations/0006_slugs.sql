ALTER TABLE "news" ADD COLUMN "slug" text NOT NULL DEFAULT '';
UPDATE "news" SET "slug" = 'news-' || "id";
CREATE UNIQUE INDEX "news_slug" ON "news" ("slug");
ALTER TABLE "member" ADD COLUMN "slug" text NOT NULL DEFAULT '';
UPDATE "member" SET "slug" = 'member-' || "id";
CREATE UNIQUE INDEX "member_slug" ON "member" ("slug");
