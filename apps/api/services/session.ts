import { randomUUID } from "node:crypto";

import type { ExpressionBuilder } from "kysely";

import { atomic, db } from "../db/client.js";
import type { Database } from "../db/schema.js";

export const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;
const IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000;

export interface SessionMember {
  memberId: number;
  email: string;
}

/** A session lives until its absolute expiry, its idle timeout, or its member's deactivation. */
function live(eb: ExpressionBuilder<Database, "session">, now: Date) {
  return eb.and([
    eb("session.expiresAt", ">=", now.toISOString()),
    eb("session.lastActiveAt", ">=", new Date(now.getTime() - IDLE_TIMEOUT_MS).toISOString()),
    eb.exists(
      eb
        .selectFrom("member")
        .select("member.id")
        .whereRef("member.id", "=", "session.memberId")
        .where("member.isActive", "=", 1),
    ),
  ]);
}

/** Stores a session for the member and returns its id. */
export async function createSession(memberId: number, now = new Date()): Promise<string> {
  const id = randomUUID();
  await db
    .insertInto("session")
    .values({
      id,
      memberId,
      expiresAt: new Date(now.getTime() + SESSION_MAX_AGE_MS).toISOString(),
      lastActiveAt: now.toISOString(),
    })
    .execute();
  return id;
}

/**
 * Returns the member of a live session and marks it active, or deletes a dead one and returns
 * undefined. One batch, so a request pays one database round trip.
 */
export async function touchSession(id: string, now = new Date()): Promise<SessionMember | undefined> {
  const [, , read] = await atomic([
    db
      .updateTable("session")
      .set({ lastActiveAt: now.toISOString() })
      .where("id", "=", id)
      .where((eb) => live(eb, now)),
    db
      .deleteFrom("session")
      .where("id", "=", id)
      .where((eb) => eb.not(live(eb, now))),
    db
      .selectFrom("session")
      .innerJoin("member", "member.id", "session.memberId")
      .select(["session.memberId", "member.email"])
      .where("session.id", "=", id),
  ]);
  return read?.rows[0] as SessionMember | undefined;
}

export async function destroySession(id: string): Promise<void> {
  await db.deleteFrom("session").where("id", "=", id).execute();
}

/** Deletes sessions past their absolute expiry or idle timeout. */
export async function sweepExpiredSessions(now = new Date()): Promise<void> {
  await db
    .deleteFrom("session")
    .where((eb) =>
      eb.or([
        eb("expiresAt", "<", now.toISOString()),
        eb("lastActiveAt", "<", new Date(now.getTime() - IDLE_TIMEOUT_MS).toISOString()),
      ]),
    )
    .execute();
}
