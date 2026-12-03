import { env } from "cloudflare:workers";

import { contentTypeOf } from "../lib/mime.js";

export async function putObject(key: string, bytes: ArrayBuffer | Uint8Array): Promise<void> {
  await env.STORAGE.put(key, bytes, { httpMetadata: { contentType: contentTypeOf(key) } });
}

export function getObject(key: string): Promise<R2ObjectBody | null> {
  return env.STORAGE.get(key);
}

export async function hasObject(key: string): Promise<boolean> {
  return (await env.STORAGE.head(key)) !== null;
}

export interface ListedObject {
  key: string;
  uploaded: Date;
}

/** Every object in the bucket, one page of up to 1000 at a time. */
export async function* listObjects(): AsyncGenerator<ListedObject[]> {
  let cursor: string | undefined;

  do {
    // oxlint-disable-next-line no-await-in-loop -- each page's cursor comes from the page before
    const page = await env.STORAGE.list({ cursor });
    yield page.objects.map(({ key, uploaded }) => ({ key, uploaded }));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
}

/** R2 deletes at most 1000 keys per call, the size of one listed page. */
export async function deleteObjects(keys: string[]): Promise<void> {
  if (keys.length > 0) await env.STORAGE.delete(keys);
}
