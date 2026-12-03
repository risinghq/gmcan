import { contentTypeOf } from "../lib/mime.js";

/** RFC 6266: a quoted ASCII fallback for old clients and the exact name in filename*. */
export function attachmentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

/**
 * Streams a stored file, so the first byte leaves when R2 starts answering. An inline file is
 * immutable under its key; an attachment carries its download name.
 */
export function fileResponse(object: R2ObjectBody, disposition: { attachment: string } | "inline"): Response {
  const headers: Record<string, string> = {
    "Content-Type": contentTypeOf(object.key),
    "Content-Length": String(object.size),
  };
  if (disposition === "inline") headers["Cache-Control"] = "public, max-age=31536000, immutable";
  else headers["Content-Disposition"] = attachmentDisposition(disposition.attachment);
  return new Response(object.body, { headers });
}
