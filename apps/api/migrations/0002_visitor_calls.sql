CREATE TABLE "visitor_calls" (
  "route" text not null,
  "visitor" text not null,
  "calls" integer not null,
  "expiresAt" text not null,
  primary key ("route", "visitor")
);
