import { randomUUID } from "node:crypto";

import { db } from "../../db/client.js";

const CHALLENGE_LIFETIME_MS = 5 * 60 * 1000;

/**
 * Stores a ceremony's challenge and returns the id the browser sends back. A challenge for a new
 * passkey belongs to the signed-in member; a sign-in challenge belongs to nobody yet.
 */
export async function saveChallenge(challenge: string, memberId: number | null, now = new Date()): Promise<string> {
  const id = randomUUID();
  await db
    .insertInto("passkey_challenge")
    .values({ id, challenge, memberId, expiresAt: new Date(now.getTime() + CHALLENGE_LIFETIME_MS).toISOString() })
    .execute();
  return id;
}

/** Returns a live challenge and deletes it, so each one is answered once. */
export async function takeChallenge(id: string, memberId: number | null, now = new Date()): Promise<string | null> {
  const row = await db
    .deleteFrom("passkey_challenge")
    .where("id", "=", id)
    .where("memberId", "is", memberId)
    .where("expiresAt", ">", now.toISOString())
    .returning("challenge")
    .executeTakeFirst();
  return row?.challenge ?? null;
}

export async function sweepExpiredChallenges(now = new Date()): Promise<void> {
  await db.deleteFrom("passkey_challenge").where("expiresAt", "<=", now.toISOString()).execute();
}
