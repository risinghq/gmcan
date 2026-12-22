import type * as z from "zod";

import type { Permission } from "./admin/account.js";

export type Method = "GET" | "POST" | "PUT" | "DELETE";

export type FileRule = "required" | "optional";

/**
 * One HTTP endpoint: the API binds its handler to it and the web calls it through it. The path is
 * relative to its resource's base and names each param as `:name`. Without a permission, any caller
 * may use it; with one, the caller's session must hold it. An endpoint with a file is multipart: its
 * body travels as JSON in the `data` field and the file in the `file` field. A limited endpoint answers
 * `rate_limited` to a visitor who calls it too often.
 */
export interface Endpoint {
  method: Method;
  path: string;
  permission?: Permission;
  limited?: true;
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  file?: FileRule;
  response: z.ZodType;
  status?: 200 | 201 | 204;
}

export type Bound<E extends Endpoint = Endpoint> = E & { base: string };

export type Resource<E extends Record<string, Endpoint> = Record<string, Endpoint>> = {
  base: string;
  endpoints: { [K in keyof E]: Bound<E[K]> };
};

export function resource<const E extends Record<string, Endpoint>>(base: string, endpoints: E): Resource<E> {
  const bound = Object.fromEntries(Object.entries(endpoints).map(([name, endpoint]) => [name, { ...endpoint, base }]));
  return { base, endpoints: bound as Resource<E>["endpoints"] };
}

/**
 * What a caller needs of an endpoint at run time, without its schemas, so the web ships no zod. The
 * type still carries the endpoint, from which a call infers its request and response.
 */
export type Route<E extends Endpoint = Endpoint> = {
  readonly method: E["method"];
  readonly path: E["path"];
  readonly base: string;
  readonly endpoint?: E;
} & (E extends { file: infer F extends FileRule } ? { readonly file: F } : { readonly file?: undefined }) &
  (E extends { status: infer S } ? { readonly status: S } : { readonly status?: undefined });

export type Routes<R extends Resource> = {
  readonly base: string;
  readonly endpoints: { readonly [K in keyof R["endpoints"]]: Route<R["endpoints"][K]> };
};

/** The route of each endpoint of a resource. */
export function routesOf(table: Resource): { base: string; endpoints: Record<string, Route> } {
  const endpoints = Object.entries(table.endpoints).map(([name, { method, path, base, file, status }]) => [
    name,
    { method, path, base, ...(file && { file }), ...(status && { status }) },
  ]);
  return { base: table.base, endpoints: Object.fromEntries(endpoints) };
}

type ParamNames<Path extends string> = Path extends `${string}:${infer Name}/${infer Rest}`
  ? Name | ParamNames<`/${Rest}`>
  : Path extends `${string}:${infer Name}`
    ? Name
    : never;

type Field<E extends Endpoint, K extends "query" | "body"> = E[K] extends z.ZodType ? z.input<E[K]> : never;

/** What a caller sends: one value per path param, and the query and body the endpoint declares. */
export type Request<E extends Endpoint> = ([ParamNames<E["path"]>] extends [never]
  ? unknown
  : { params: Record<ParamNames<E["path"]>, string | number> }) &
  (E["query"] extends z.ZodType ? { query?: Field<E, "query"> } : unknown) &
  (E["body"] extends z.ZodType ? { body: Field<E, "body"> } : unknown) &
  (E["file"] extends "required" ? { file: Blob } : E["file"] extends "optional" ? { file?: Blob | null } : unknown);

export type Response<E extends Endpoint> = z.output<E["response"]>;

/** The URL path of a call, with each `:name` replaced by its encoded param. */
export function pathOf(endpoint: { base: string; path: string }, params: Record<string, string | number> = {}): string {
  const path = endpoint.path.replace(/:(\w+)/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Missing param ${name} for ${endpoint.base}${endpoint.path}`);
    return encodeURIComponent(String(value));
  });
  return `${endpoint.base}${path === "/" ? "" : path}`;
}
