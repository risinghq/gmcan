import { type PreviewDraft, PreviewDraftSchema } from "@gmcan/contracts/public";

/**
 * The draft in a preview request, or the status that refuses it.
 * Only JSON is read: another site's form cannot send it, so it cannot open a forged page here.
 */
export async function readDraft(request: Request): Promise<PreviewDraft | 404 | 415 | 422> {
  if (request.method !== "POST") return 404;
  const type = request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") return 415;
  const body: unknown = await request.json().catch(() => null);
  return PreviewDraftSchema.safeParse(body).data ?? 422;
}
