import { defineMiddleware } from "astro:middleware";

/**
 * Finishes the page before its status is sent. Astro streams, so a view whose API read fails would otherwise
 * answer 200 with an empty page. Reading the body here makes the failure throw, and Astro answers with 500.astro.
 */
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  return response.body ? new Response(await response.arrayBuffer(), response) : response;
});
