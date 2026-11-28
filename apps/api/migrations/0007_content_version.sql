CREATE TABLE "site_state" (
  "id" integer PRIMARY KEY CHECK ("id" = 1),
  "contentVersion" text NOT NULL
);
INSERT INTO "site_state" ("id", "contentVersion") VALUES (1, lower(hex(randomblob(8))));
