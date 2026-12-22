CREATE TABLE "email_settings" (
  "id" integer not null primary key check ("id" = 1),
  "applicationRecipient" text not null
);
