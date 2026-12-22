import { translationsBy } from "@gmcan/contracts/locale";

import { hashPassword } from "../../lib/password.js";
import { distinctSlugs } from "../../lib/slug.js";
import { db } from "../client.js";
import { insertInChunks } from "./chunks.js";
import { seedData } from "./data.js";
import { today } from "./rows.js";

export async function memberIdsByEmail(): Promise<Map<string, number>> {
  const emails = seedData.members.map((member) => member.email);
  const rows = await db.selectFrom("member").select(["id", "email"]).where("email", "in", emails).execute();
  return new Map(rows.map((row) => [row.email, row.id]));
}

export async function seedMembers(password: string) {
  const passwordHash = await hashPassword(password);
  const slugs = distinctSlugs(seedData.members.map((member) => `${member.firstName} ${member.lastName}`));

  await insertInChunks(
    seedData.members.map((member, index) => ({
      dni: `seed-${index + 1}`,
      slug: slugs[index] ?? "",
      email: member.email,
      passwordHash,
      firstName: member.firstName,
      lastName: member.lastName,
      maternalName: member.maternalName,
      birthDate: null,
      isActive: member.isActive ? 1 : 0,
      roleCode: member.roleCode,
      memberTypeCode: member.memberTypeCode,
      prefixCode: member.prefixCode,
      genderCode: null,
      translations: JSON.stringify(translationsBy((locale) => ({ bio: member.bio[locale] }))),
      createdAt: today,
      updatedAt: today,
    })),
    (chunk) =>
      db
        .insertInto("member")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}
