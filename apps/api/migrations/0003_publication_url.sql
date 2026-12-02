ALTER TABLE "publication" ADD COLUMN "url" text check ("url" glob 'http://?*' or "url" glob 'https://?*');

UPDATE "publication" SET "url" = 'https://hdl.handle.net/20.500.12672/12312' WHERE "id" = 67 AND "doi" IS NULL;

UPDATE "publication" SET "url" = 'https://hdl.handle.net/20.500.12672/10629' WHERE "id" = 64 AND "doi" IS NULL;
