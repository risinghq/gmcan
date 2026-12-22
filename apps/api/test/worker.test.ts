import { beforeEach, describe, expect, test } from "bun:test";

import { app } from "../app.js";
import { atomic, db } from "../db/client.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { putObject } from "../storage/bucket.js";
import { seedMember } from "./factories.js";

beforeEach(async () => {
  await db.deleteFrom("asset").execute();
  await db.deleteFrom("member").execute();
  await seedMember({ email: "author@example.test" });
});

const insert = () => db.insertInto("journal").values({ id: 1, name: "Revista" });

const request = (email: string) =>
  app.request("/api/email/password-reset/request", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });

const withoutTrace = async (res: Response) => {
  const { traceId: _traceId, ...error } = ((await res.json()) as any).error;
  return error;
};

describe("atomic writes", () => {
  test("a failing statement rolls back the statements before it", async () => {
    await expect(atomic([insert(), insert()])).rejects.toThrow();
    expect(await db.selectFrom("journal").select("id").execute()).toEqual([]);
  });
});

describe("email", () => {
  test("a password reset gives the same refusal for known and unknown addresses and stores no token", async () => {
    const known = await request("author@example.test");
    const unknown = await request("nobody@example.test");
    expect([known.status, unknown.status]).toEqual([503, 503]);
    expect(await withoutTrace(known)).toEqual(await withoutTrace(unknown));
    expect(await db.selectFrom("password_reset").select("tokenHash").execute()).toEqual([]);
  });
});

describe("caching", () => {
  test("public reads may be shared and admin reads may not", async () => {
    const research = await app.request("/api/research");
    expect(research.status).toBe(200);
    expect(research.headers.get("cache-control")).toBe("public, max-age=60");

    const admin = await app.request("/admin/account/me");
    expect(admin.status).toBe(401);
    expect(admin.headers.get("cache-control")).toBeNull();
  });

  test("a failed public read is not cacheable", async () => {
    const res = await app.request("/api/events/999999");
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toBeNull();
  });
});

describe("assets in R2", () => {
  test("a stored asset is served with its type and cache headers", async () => {
    await putObject("test/pixel.png", new Uint8Array([1, 2, 3]));
    const row = await db
      .insertInto("asset")
      .values({
        storageKey: "test/pixel.png",
        mimeDetected: "image/png",
        ext: "png",
        sizeBytes: 3,
        sha256: "0",
        createdAt: "2026-01-01",
        deletedAt: null,
      })
      .executeTakeFirstOrThrow();

    const res = await app.request(`/api/assets/${row.insertId}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toContain("immutable");
    expect(res.headers.get("content-length")).toBe("3");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  test("an asset whose object is missing is not found", async () => {
    const row = await db
      .insertInto("asset")
      .values({
        storageKey: "test/missing.png",
        mimeDetected: "image/png",
        ext: "png",
        sizeBytes: 1,
        sha256: "1",
        createdAt: "2026-01-01",
        deletedAt: null,
      })
      .executeTakeFirstOrThrow();
    expect((await app.request(`/api/assets/${row.insertId}`)).status).toBe(404);
  });
});

describe("password hashing", () => {
  test("verifies the right password and rejects others", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });

  test("salts each hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });
});
