CREATE TABLE "passkey" ("id" text not null primary key, "memberId" integer not null references "member" ("id") on delete cascade, "publicKey" text not null, "counter" integer not null, "transports" text not null, "createdAt" text not null, "lastUsedAt" text);

CREATE INDEX "passkey_member_idx" ON "passkey" ("memberId");

CREATE TABLE "passkey_challenge" ("id" text not null primary key, "challenge" text not null, "memberId" integer references "member" ("id") on delete cascade, "expiresAt" text not null);
