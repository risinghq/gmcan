import { createHash } from "node:crypto";

import { extensionOf } from "../../lib/mime.js";

const KIND_EXTENSIONS = {
  image: ["png", "jpg", "jpeg", "webp"],
  brandImage: ["png", "svg"],
  document: ["pdf"],
} as const;

export type FileKind = keyof typeof KIND_EXTENSIONS;

/** A new bucket key for the uploaded name, or null when its extension is not allowed for the kind. */
export function storageKeyFor(fileName: string, kind: FileKind): string | null {
  const ext = extensionOf(fileName);
  const allowed: readonly string[] = KIND_EXTENSIONS[kind];
  return allowed.includes(ext) ? `${crypto.randomUUID()}.${ext}` : null;
}

/** The name after the last path separator, without control characters. */
export function baseName(fileName: string): string | null {
  const last = fileName.split(/[\\/]/).pop() ?? "";
  const name = [...last]
    .filter((char) => char >= " " && char !== "\x7f")
    .join("")
    .trim();
  return name || null;
}

export function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}
