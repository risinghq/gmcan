import type { Bound, Endpoint, Resource } from "@gmcan/contracts/endpoint";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import type { z } from "zod";

import { requirePermission } from "../middleware/authz.js";
import { invalidRequest } from "./errors/app-error.js";
import { respond } from "./respond.js";
import { translationLocaleIssues } from "./translation-locales.js";
import { extractFirstFile } from "./upload.js";
import { validate } from "./validate.js";

type Parsed<S> = S extends z.ZodType ? z.output<S> : undefined;

/** What a handler receives: the endpoint's params, query and body after validation. */
export interface Input<E extends Endpoint> {
  params: Parsed<E["params"]>;
  query: Parsed<E["query"]>;
  body: Parsed<E["body"]>;
  file: E["upload"] extends true ? File : undefined;
}

export type Handler<E extends Endpoint> = (c: Context, input: Input<E>) => Promise<z.input<E["response"]>>;

export type Handlers<R extends Resource> = { [K in keyof R["endpoints"]]: Handler<R["endpoints"][K]> };

export interface Routes {
  base: string;
  router: Hono;
}

/** A router that serves each endpoint of the resource through its handler. */
export function routes<R extends Resource>(resource: R, handlers: Handlers<R>): Routes {
  const router = new Hono();
  for (const [name, endpoint] of Object.entries(resource.endpoints)) {
    const handler = handlers[name as keyof Handlers<R>] as Handler<Endpoint>;
    router.on(endpoint.method, [endpoint.path], ...guards(endpoint), async (c) => {
      const body = await handler(c, await inputOf(c, endpoint));
      if (endpoint.status === 204) return c.body(null, 204);
      return respond(c, endpoint.response, body, endpoint.status);
    });
  }
  return { base: resource.base, router };
}

/** Mounts each resource on the app that serves the prefix its base starts with. */
export function mount(app: Hono, prefix: string, all: Routes[]) {
  for (const { base, router } of all) {
    if (!base.startsWith(`${prefix}/`)) throw new Error(`${base} is not under ${prefix}`);
    app.route(base.slice(prefix.length), router);
  }
}

function guards(endpoint: Bound): MiddlewareHandler[] {
  const all: MiddlewareHandler[] = [];
  if (endpoint.permission) all.push(requirePermission(endpoint.permission));
  if (endpoint.params) all.push(validate("param", endpoint.params));
  if (endpoint.query) all.push(validate("query", endpoint.query));
  if (endpoint.body && !endpoint.upload) all.push(validate("json", endpoint.body));
  return all;
}

async function inputOf(c: Context, endpoint: Bound): Promise<Input<Endpoint>> {
  const valid = (target: "param" | "query" | "json") => (c.req.valid as (target: string) => unknown)(target);
  const params = endpoint.params ? valid("param") : undefined;
  const query = endpoint.query ? valid("query") : undefined;
  if (!endpoint.upload) {
    const body = endpoint.body ? valid("json") : undefined;
    return { params, query, body: withConfiguredLocales(body), file: undefined };
  }

  const form = await c.req.parseBody({ all: true });
  const parsed = endpoint.body?.safeParse(form);
  if (parsed && !parsed.success) throw invalidRequest("Invalid request", parsed.error.issues);
  const file = extractFirstFile(form);
  if (!file) throw invalidRequest("No file uploaded");
  return { params, query, body: parsed?.data, file } as unknown as Input<Endpoint>;
}

function withConfiguredLocales(body: unknown) {
  const issues = translationLocaleIssues(body);
  if (issues.length > 0) throw invalidRequest("Invalid request", issues);
  return body;
}
