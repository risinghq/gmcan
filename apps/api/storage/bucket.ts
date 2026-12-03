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
