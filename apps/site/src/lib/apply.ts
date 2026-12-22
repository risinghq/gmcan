import { EmailApi } from "@gmcan/contracts/routes";

import { post } from "./api";
import { type Application, type CheckedApplication, checkApplication, readApplication } from "./application";

export interface Outcome {
  status: 200 | 303 | 422 | 502;
  values: Application;
  checked: CheckedApplication | null;
}

/**
 * Answers the application form: 303 once it is sent, 422 when a field needs work and 502 when sending failed.
 * Astro honours a status or a redirect only from a route, so the routes apply the outcome.
 */
export async function answerApplication(page: {
  request: Request;
  url: URL;
  currentLocale: string | undefined;
  locals: App.Locals;
}): Promise<Outcome> {
  if (page.request.method !== "POST") return { status: 200, values: readApplication(), checked: null };

  // A body that is not a form reads as a blank application.
  const values = readApplication(await page.request.formData().catch(() => undefined));
  const checked = checkApplication(values);
  if (!checked.request) return { status: 422, values, checked };
  const sent = await post(page, EmailApi.endpoints.contact, { body: checked.request });
  return { status: sent ? 303 : 502, values, checked };
}
