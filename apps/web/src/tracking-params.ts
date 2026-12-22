/** Parameters that ads, mail and social links add. Only scripts in the browser read them. */
const TRACKING_PARAM = /^(utm_.+|fbclid|gclid|gbraid|wbraid|msclkid|ttclid|igshid|igsh|mc_cid|mc_eid|_ga|_gl|srsltid)$/;

/** The request for the same page without tracking parameters, so every shared link uses one cached copy. */
export function withoutTracking(request: Request): Request {
  if (request.method !== "GET") return request;
  const url = new URL(request.url);
  const tracking = [...url.searchParams.keys()].filter((name) => TRACKING_PARAM.test(name));
  if (tracking.length === 0) return request;
  for (const name of tracking) url.searchParams.delete(name);
  return new Request(url, request);
}
