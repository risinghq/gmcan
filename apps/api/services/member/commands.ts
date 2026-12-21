import type { MemberCreate, MemberProfileWrite, MemberWrite } from "@gmcan/contracts/admin";
import type { Compilable, Expression, RawBuilder, SqlBool } from "kysely";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";
import { conflict } from "../../lib/errors/app-error.js";
import { hashPassword } from "../../lib/password.js";
import { slotWrite } from "../assets/service.js";
import type { SlotFile } from "../assets/types.js";
import { newSlug } from "../slug.js";

function memberTranslationRows(memberId: number | RawBuilder<number>, translations: MemberWrite["translations"]) {
  return db
    .insertInto("member_translation")
    .values(Object.entries(translations).map(([locale, tr]) => ({ memberId, locale, bio: tr.bio })));
}

function profileRow(data: MemberProfileWrite) {
  return {
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    maternalName: data.maternalName,
    birthDate: data.birthDate || null,
    prefixCode: data.prefixCode,
    genderCode: data.genderCode,
  };
}

function adminRow(data: MemberWrite) {
  return { ...profileRow(data), isActive: data.isActive, roleCode: data.roleCode, memberTypeCode: data.memberTypeCode };
}

export async function createMember(data: MemberCreate, photo: SlotFile | null = null) {
  const now = new Date().toISOString();
  const memberId = lastInsertId("member");
  const results = await atomic([
    db.insertInto("member").values({
      ...adminRow(data),
      slug: await newSlug("member", `${data.firstName} ${data.lastName}`),
      dni: data.dni,
      passwordHash: await hashPassword(data.password),
      createdAt: now,
      updatedAt: now,
    }),
    memberTranslationRows(memberId, data.translations),
    ...(await slotWrite("member", "photo", memberId, photo)),
  ]);
  return insertedId(results, 0);
}

export async function updateMember(id: number, data: MemberWrite, photo: SlotFile | null = null) {
  await atomic([
    db
      .updateTable("member")
      .set({ ...adminRow(data), updatedAt: new Date().toISOString() })
      .where("id", "=", id),
    db.deleteFrom("member_translation").where("memberId", "=", id),
    memberTranslationRows(id, data.translations),
    ...(await slotWrite("member", "photo", id, photo)),
  ]);
}

/** A member's own write: it cannot reach the role, the active flag, the type or the DNI. */
export async function updateMemberProfile(id: number, data: MemberProfileWrite) {
  await atomic([
    db
      .updateTable("member")
      .set({ ...profileRow(data), updatedAt: new Date().toISOString() })
      .where("id", "=", id),
    db.deleteFrom("member_translation").where("memberId", "=", id),
    memberTranslationRows(id, data.translations),
  ]);
}

/** `project_member` cascades, so the check here is what keeps a project from losing its people. */
export async function deleteMember(id: number) {
  const projects = db.selectFrom("project_member").select("memberId").where("memberId", "=", id);
  const { numDeletedRows } = await db
    .deleteFrom("member")
    .where("id", "=", id)
    .where((eb) => eb.not(eb.exists(projects)))
    .executeTakeFirstOrThrow();
  if (numDeletedRows === 0n && (await projects.executeTakeFirst())) throw conflict("The member belongs to a project");
}

/**
 * The queries that change a password, end the member's sessions and spend their reset token, so
 * neither a stolen session nor an emailed link outlives the password. `keepSessionId` spares the
 * session that made the change. `guard` makes every query apply only while it holds, so a batch
 * that lost a race changes nothing. The password update comes first: its affected-row count says
 * whether the guard held. The reset row goes last because the guard may read it.
 */
export async function passwordChangeQueries(
  memberId: number,
  newPassword: string,
  options: { keepSessionId?: string; guard?: Expression<SqlBool> } = {},
): Promise<Compilable[]> {
  const { keepSessionId, guard } = options;
  return [
    db
      .updateTable("member")
      .set({ passwordHash: await hashPassword(newPassword), updatedAt: new Date().toISOString() })
      .where("id", "=", memberId)
      .$if(guard !== undefined, (qb) => qb.where(guard as Expression<SqlBool>)),
    db
      .deleteFrom("session")
      .where("memberId", "=", memberId)
      .$if(keepSessionId !== undefined, (qb) => qb.where("id", "!=", keepSessionId as string))
      .$if(guard !== undefined, (qb) => qb.where(guard as Expression<SqlBool>)),
    db
      .deleteFrom("password_reset")
      .where("memberId", "=", memberId)
      .$if(guard !== undefined, (qb) => qb.where(guard as Expression<SqlBool>)),
  ];
}

export async function updatePassword(memberId: number, newPassword: string, keepSessionId?: string) {
  await atomic(await passwordChangeQueries(memberId, newPassword, { keepSessionId }));
}
