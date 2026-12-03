import type { Bound, Endpoint, Resource } from "@gmcan/contracts/endpoint";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import type { z } from "zod";

import { requirePermission } from "../middleware/authz.js";
import { invalidRequest } from "./errors/app-error.js";
import { respond } from "./respond.js";
import { translationLocaleIssues } from "./translation-locales.js";
import { validate } from "./validate.js";

type Parsed<S> = S extends z.ZodType ? z.output<S> : undefined;

/** What a handler receives: the endpoint's params, query and body after validation. */
export interface Input<E extends Endpoint> {
  params: Parsed<E["params"]>;
  query: Parsed<E["query"]>;
  body: Parsed<E["body"]>;
  file: E["file"] extends "required" ? File : E["file"] extends "optional" ? File | null : undefined;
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
      const body = await handler(c, (await inputOf(c, endpoint)) as Input<Endpoint>);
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
  if (endpoint.body && !endpoint.file) all.push(validate("json", endpoint.body));
  return all;
}

type RawInput = { params: unknown; query: unknown; body: unknown; file: File | null | undefined };

async function inputOf(c: Context, endpoint: Bound): Promise<RawInput> {
  const valid = (target: "param" | "query" | "json") => (c.req.valid as (target: string) => unknown)(target);
  const params = endpoint.params ? valid("param") : undefined;
  const query = endpoint.query ? valid("query") : undefined;
  if (!endpoint.file) {
    const body = endpoint.body ? valid("json") : undefined;
    return { params, query, body: withConfiguredLocales(body), file: undefined };
  }

  const multipart = c.req.header("content-type")?.startsWith("multipart/form-data") ?? false;
  if (!multipart && endpoint.file === "optional") {
    const body = endpoint.body ? withConfiguredLocales(parseBody(endpoint.body, await c.req.text())) : undefined;
    return { params, query, body, file: null };
  }

  const form = await c.req.formData().catch(() => {
    throw invalidRequest("Expected a multipart body");
  });
  const file = form.get("file");
  if (endpoint.file === "required" && !(file instanceof File)) throw invalidRequest("No file uploaded");
  const body = endpoint.body ? withConfiguredLocales(parseBody(endpoint.body, form.get("data"))) : undefined;
  return { params, query, body, file: file instanceof File ? file : null };
}

/** A file endpoint's JSON body: the request itself, or the `data` field of a multipart request. */
function parseBody(schema: z.ZodType, data: FormDataEntryValue | null): unknown {
  if (typeof data !== "string") throw invalidRequest("Missing data field");
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    throw invalidRequest("The body is not JSON");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw invalidRequest("Invalid request", parsed.error.issues);
  return parsed.data;
}

function withConfiguredLocales(body: unknown) {
  const issues = translationLocaleIssues(body);
  if (issues.length > 0) throw invalidRequest("Invalid request", issues);
  return body;
}
