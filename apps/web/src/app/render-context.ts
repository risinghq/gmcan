import type { ServiceBinding } from "../edge-cache";

/** What the worker hands each render through Angular's REQUEST_CONTEXT. */
export interface RenderContext {
  /** The API worker, reached without leaving Cloudflare. */
  api?: ServiceBinding;
  /** The site's public origin, which also serves the API under /api and /admin. */
  origin: string;
  /** The Cloudflare Web Analytics site token the Worker variables set. */
  analyticsToken?: string | null;
}
