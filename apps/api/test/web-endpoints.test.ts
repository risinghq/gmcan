import { describe, expect, test } from "bun:test";

import * as tables from "@gmcan/contracts/api";
import { type Route, pathOf, routesOf } from "@gmcan/contracts/endpoint";
import * as routes from "@gmcan/contracts/routes";

import { app } from "../app.js";

const endpoints = Object.values(routes).flatMap((table) => Object.values(table.endpoints) as Route[]);

function sampleParams(endpoint: Route): Record<string, string> {
  return Object.fromEntries([...endpoint.path.matchAll(/:(\w+)/g)].map(([, name]) => [name, "1"]));
}

function routePattern(path: string): RegExp {
  const source = path
    .split("/")
    .map((segment) => (segment.startsWith(":") ? "[^/]+" : segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    .join("/");
  return new RegExp(`^${source}/?$`);
}

const handlers = app.routes
  .filter((route) => route.method !== "ALL")
  .map((route) => ({ method: route.method, pattern: routePattern(route.path) }));

describe("endpoint tables", () => {
  test("the web's routes are the tables without their schemas; `bun run routes` rewrites them", () => {
    const fromTables = Object.fromEntries(Object.entries(tables).map(([name, table]) => [name, routesOf(table)]));
    expect<object>(fromTables).toEqual({ ...routes });
  });

  test("the app serves every endpoint the web can call, with its method", () => {
    const unserved = endpoints
      .map((endpoint) => `${endpoint.method} ${pathOf(endpoint, sampleParams(endpoint))}`)
      .filter((call) => {
        const [method, path] = call.split(" ");
        return !handlers.some((route) => route.method === method && route.pattern.test(path));
      });
    expect(endpoints.length).toBeGreaterThan(80);
    expect(unserved).toEqual([]);
  });

  test("no two endpoints claim the same method and path", () => {
    const keys = endpoints.map((endpoint) => `${endpoint.method} ${endpoint.base}${endpoint.path}`);
    expect(keys.length - new Set(keys).size).toBe(0);
  });
});
