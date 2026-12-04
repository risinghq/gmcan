import type { Passkey } from "@gmcan/contracts/admin";

import { db } from "../../db/client.js";

export interface Credential {
  id: string;
  publicKey: string;
  counter: number;
  transports: string[];
}

export interface StoredCredential extends Credential {
  memberId: number;
}

export async function addPasskey(memberId: number, credential: Credential, now = new Date()): Promise<void> {
  await db
    .insertInto("passkey")
    .values({
      id: credential.id,
      memberId,
      publicKey: credential.publicKey,
      counter: credential.counter,
      transports: JSON.stringify(credential.transports),
      createdAt: now.toISOString(),
    })
    .execute();
}

export function listPasskeys(memberId: number): Promise<Passkey[]> {
  return db
    .selectFrom("passkey")
    .select(["id", "createdAt", "lastUsedAt"])
    .where("memberId", "=", memberId)
    .orderBy("createdAt")
    .execute();
}

/** The ids of the member's passkeys, so a device that already holds one is not offered another. */
export async function passkeyIds(memberId: number): Promise<string[]> {
  const rows = await db.selectFrom("passkey").select("id").where("memberId", "=", memberId).execute();
  return rows.map((row) => row.id);
}

export async function findPasskey(id: string): Promise<StoredCredential | undefined> {
  const row = await db
    .selectFrom("passkey")
    .select(["id", "memberId", "publicKey", "counter", "transports"])
    .where("id", "=", id)
    .executeTakeFirst();
  return row && { ...row, transports: JSON.parse(row.transports) as string[] };
}

export async function markPasskeyUsed(id: string, counter: number, now = new Date()): Promise<void> {
  await db.updateTable("passkey").set({ counter, lastUsedAt: now.toISOString() }).where("id", "=", id).execute();
}

/** Deletes one of the member's passkeys. Another member's id deletes nothing. */
export async function removePasskey(memberId: number, id: string): Promise<void> {
  await db.deleteFrom("passkey").where("id", "=", id).where("memberId", "=", memberId).execute();
}
