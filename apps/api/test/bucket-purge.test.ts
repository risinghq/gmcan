import { beforeEach, expect, test } from "bun:test";

import { env } from "cloudflare:workers";

import { db } from "../db/client.js";
import { purgeBucket } from "../services/assets/purge.js";
import { listObjects, putObject } from "../storage/bucket.js";
import { seedAsset } from "./factories.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS);

async function bucketKeys(): Promise<string[]> {
  const keys: string[] = [];
  for await (const page of listObjects()) keys.push(...page.map((object) => object.key));
  return keys.toSorted();
}

beforeEach(async () => {
  await env.STORAGE.delete(await bucketKeys());
  await db.deleteFrom("asset").execute();
});

test("an object with no asset row is purged once it is a day old", async () => {
  await putObject("orphan.png", new Uint8Array([1]));

  await purgeBucket(daysFromNow(0.5));
  expect(await bucketKeys()).toEqual(["orphan.png"]);

  await purgeBucket(daysFromNow(2));
  expect(await bucketKeys()).toEqual([]);
});

test("a retired asset's object is purged 30 days after retirement, and its row stays", async () => {
  await putObject("retired.png", new Uint8Array([1]));
  const assetId = await seedAsset({ storageKey: "retired.png", deletedAt: new Date().toISOString() });

  await purgeBucket(daysFromNow(29));
  expect(await bucketKeys()).toEqual(["retired.png"]);

  await purgeBucket(daysFromNow(31));
  expect(await bucketKeys()).toEqual([]);
  expect(await db.selectFrom("asset").select("id").where("id", "=", assetId).executeTakeFirst()).toBeDefined();
});

test("a live asset's object is never purged", async () => {
  await putObject("live.png", new Uint8Array([1]));
  await seedAsset({ storageKey: "live.png" });

  await purgeBucket(daysFromNow(365));
  expect(await bucketKeys()).toEqual(["live.png"]);
});

test("the purge reaches every page of a bucket larger than one listing", async () => {
  const keys = Array.from({ length: 1001 }, (_, i) => `orphan-${String(i).padStart(4, "0")}.png`);
  await Promise.all(keys.map((key) => putObject(key, new Uint8Array([1]))));
  await putObject("live.png", new Uint8Array([1]));
  await seedAsset({ storageKey: "live.png" });

  await purgeBucket(daysFromNow(2));
  expect(await bucketKeys()).toEqual(["live.png"]);
});
