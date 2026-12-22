import { Timing, TIMING_HEADER } from "@gmcan/contracts/timing";
import { defineMiddleware } from "astro:middleware";

/**
 * Finishes the page before its status is sent. Astro streams, so a view whose API read fails would otherwise
 * answer 200 with an empty page. Reading the body here makes the failure throw, and Astro answers with 500.astro.
 * It also means every API read is over when the timing header is written.
 */
export const onRequest = defineMiddleware(async ({ locals }, next) => {
  locals.timing = new Timing();
  const rendered = await next();
  const response = new Response(rendered.body && (await rendered.arrayBuffer()), rendered);
  response.headers.set(TIMING_HEADER, locals.timing.toHeader());
  return response;
});
