import type { ServiceBinding } from "../edge-cache";
import type { AnalyticsIds } from "./analytics/analytics-ids";

/** What the worker hands each render through Angular's REQUEST_CONTEXT. */
export interface RenderContext {
  /** The API worker, reached without leaving Cloudflare. */
  api?: ServiceBinding;
  /** The site's public origin, which also serves the API under /api and /admin. */
  origin: string;
  /** The trackers the Worker variables turn on. */
  analytics?: AnalyticsIds;
}
