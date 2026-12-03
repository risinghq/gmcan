import type { NewsWrite } from "@gmcan/contracts/admin";
import type { Insertable } from "kysely";

import { app } from "../app.js";
import { db } from "../db/client.js";
import type { AssetTable, MemberTable } from "../db/schema.js";
import { hashPassword } from "../lib/password.js";
import { createNews } from "../services/news/commands.js";

const STAMP = "2026-01-01";

// The production cost spends ~150ms per hash and per login. Verifying reads the cost from the hash,
// so a cheap fixture hash keeps login on the real code path.
const FIXTURE_COST = { N: 2 ** 10, r: 8, p: 1 };
const hashes = new Map<string, Promise<string>>();

function storedPasswordHash(password: string): Promise<string> {
  let hash = hashes.get(password);
  if (!hash) {
    hash = hashPassword(password, FIXTURE_COST);
    hashes.set(password, hash);
  }
  return hash;
}

let serial = 0;

type MemberValues = Partial<Insertable<MemberTable>> & { password?: string };

/** Inserts a member and returns its id. A `password` is stored hashed so the member can sign in. */
export async function seedMember({ password, ...values }: MemberValues = {}): Promise<number> {
  const dni = values.dni ?? String(90000000 + ++serial);
  const row = await db
    .insertInto("member")
    .values({
      dni,
      slug: `m-${dni}`,
      email: `${dni}@example.test`,
      passwordHash: password ? await storedPasswordHash(password) : "x",
      firstName: "Test",
      lastName: "Member",
      maternalName: null,
      birthDate: null,
      isActive: 1,
      roleCode: "researcher",
      memberTypeCode: "researcher",
      prefixCode: null,
      genderCode: null,
      createdAt: STAMP,
      updatedAt: STAMP,
      ...values,
    })
    .executeTakeFirstOrThrow();
  return Number(row.insertId);
}

/** Signs in through the API and returns the session cookie. */
export async function signIn(email: string, password: string): Promise<string> {
  const res = await app.request("/admin/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (res.status !== 200) throw new Error(`sign-in as ${email} returned ${res.status}`);
  return res.headers.get("set-cookie")!.split(";")[0]!;
}

/** Creates a published news item through the news service and returns its id. */
export function seedNews(values: Partial<NewsWrite> & Pick<NewsWrite, "authorId">): Promise<number> {
  const text = { title: "Noticia", summary: "Resumen", body: "<p>Cuerpo</p>" };
  return createNews({
    statusCode: "published",
    newsKindCode: "general",
    translations: { es: text, en: text },
    ...values,
  });
}

/** Inserts an asset row and returns its id. The bucket holds no object for it until a test puts one. */
export async function seedAsset(values: Partial<Insertable<AssetTable>> = {}): Promise<number> {
  const row = await db
    .insertInto("asset")
    .values({
      storageKey: `test/${++serial}.png`,
      mimeDetected: "image/png",
      ext: "png",
      sizeBytes: 1,
      sha256: "0",
      createdAt: STAMP,
      deletedAt: null,
      ...values,
    })
    .executeTakeFirstOrThrow();
  return Number(row.insertId);
}
