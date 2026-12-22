import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cachedFileFetch, cachedPageFetch, FRESH_SECONDS, STALE_SECONDS, type ServiceBinding } from "./edge-cache";

/** A Cache that keeps entries until their max-age passes, as a colo's cache does. */
class MemoryCache {
  private readonly entries = new Map<string, { response: Response; expiresAt: number }>();

  async match(request: Request): Promise<Response | undefined> {
    const entry = this.entries.get(request.url);
    if (!entry || entry.expiresAt <= Date.now()) return undefined;
    return entry.response.clone();
  }

  async put(request: Request, response: Response): Promise<void> {
    const maxAge = Number(/max-age=(\d+)/.exec(response.headers.get("Cache-Control") ?? "")?.[1] ?? 0);
    this.entries.set(request.url, { response, expiresAt: Date.now() + maxAge * 1000 });
  }

  async delete(request: Request): Promise<boolean> {
    return this.entries.delete(request.url);
  }
}

function setup(headers: Record<string, string> = { "Cache-Control": "public, max-age=60" }) {
  let body = "v1";
  let content = "c1";
  let status = 200;
  let calls = 0;
  const api: ServiceBinding = {
    async fetch() {
      calls += 1;
      return new Response(body, { status, headers });
    },
  };
  const pending: Promise<unknown>[] = [];
  const ctx = { waitUntil: (work: Promise<unknown>) => void pending.push(work) };
  const cache = new MemoryCache() as unknown as Cache;
  return {
    calls: () => calls,
    publish(next: string) {
      body = next;
    },
    /** An admin write: new content and a new content version. */
    edit(next: string) {
      body = next;
      content = `c-${next}`;
    },
    respondWith(next: number) {
      status = next;
    },
    async get(path: string) {
      const request = new Request(`https://site.test${path}`);
      const response = await cachedFileFetch(request, async () => content, api, cache, ctx);
      await Promise.all(pending.splice(0));
      return { cache: response.headers.get("X-Cache"), text: await response.text(), headers: response.headers };
    },
    async page(path: string, deploy = "v1") {
      const request = new Request(`https://site.test${path}`);
      const version = { deploy, content };
      const response = await cachedPageFetch(request, version, () => api.fetch(request), cache, ctx);
      await Promise.all(pending.splice(0));
      return { cache: response.headers.get("X-Cache"), text: await response.text(), headers: response.headers };
    },
  };
}

describe("cachedFileFetch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks the API once, then answers from the cache with the API's own cache policy", async () => {
    const site = setup();
    expect((await site.get("/api/assets/3")).cache).toBe("MISS");
    const second = await site.get("/api/assets/3");
    expect(second.cache).toBe("HIT");
    expect(second.text).toBe("v1");
    expect(second.headers.get("Cache-Control")).toBe("public, max-age=60");
    expect(second.headers.has("X-Cached-At")).toBe(false);
    expect(site.calls()).toBe(1);
  });

  it("never serves an asset past the fresh period", async () => {
    const site = setup();
    await site.get("/api/assets/3");
    site.respondWith(404);
    vi.advanceTimersByTime((FRESH_SECONDS + 1) * 1000);
    expect((await site.get("/api/assets/3")).cache).toBeNull();
    expect(site.calls()).toBe(2);
  });

  it("stops serving older copies as soon as the content version changes", async () => {
    const site = setup();
    await site.get("/api/assets/3");
    site.edit("v2");
    expect(await site.get("/api/assets/3")).toMatchObject({ cache: "MISS", text: "v2" });
    expect(await site.get("/api/assets/3")).toMatchObject({ cache: "HIT", text: "v2" });
  });
});

describe("cachedPageFetch", () => {
  const html = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" };

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders a page once per deploy and tells the browser to revalidate", async () => {
    const site = setup(html);
    expect((await site.page("/news", "v1")).cache).toBe("MISS");
    expect((await site.page("/news", "v2")).cache).toBe("MISS");
    const repeat = await site.page("/news", "v2");
    expect(repeat.cache).toBe("HIT");
    expect(repeat.headers.get("Cache-Control")).toBe("no-cache");
    expect(site.calls()).toBe(2);
  });

  it("serves the previous render while a new one is made", async () => {
    const site = setup(html);
    await site.page("/");
    site.publish("v2");
    vi.advanceTimersByTime((FRESH_SECONDS + 1) * 1000);
    expect(await site.page("/")).toMatchObject({ cache: "STALE", text: "v1" });
    expect(await site.page("/")).toMatchObject({ cache: "HIT", text: "v2" });
  });

  it("renders again once the stale period is over", async () => {
    const site = setup(html);
    await site.page("/news");
    site.publish("v2");
    vi.advanceTimersByTime((FRESH_SECONDS + STALE_SECONDS + 1) * 1000);
    expect(await site.page("/news")).toMatchObject({ cache: "MISS", text: "v2" });
  });

  it("drops a page whose new render is no longer shareable", async () => {
    const site = setup(html);
    await site.page("/news/taller-dft");
    site.respondWith(404);
    vi.advanceTimersByTime((FRESH_SECONDS + 1) * 1000);
    expect((await site.page("/news/taller-dft")).cache).toBe("STALE");
    expect((await site.page("/news/taller-dft")).cache).toBeNull();
    expect(site.calls()).toBe(3);
  });

  it("keeps the previous render while the site fails, then replaces it", async () => {
    const site = setup(html);
    await site.page("/news");
    site.respondWith(500);
    vi.advanceTimersByTime((FRESH_SECONDS + 1) * 1000);
    expect(await site.page("/news")).toMatchObject({ cache: "STALE", text: "v1" });
    expect(await site.page("/news")).toMatchObject({ cache: "STALE", text: "v1" });
    site.respondWith(200);
    site.publish("v2");
    await site.page("/news");
    expect(await site.page("/news")).toMatchObject({ cache: "HIT", text: "v2" });
  });

  it("renders a page again once the content version changes", async () => {
    const site = setup(html);
    await site.page("/news");
    site.edit("v2");
    expect(await site.page("/news")).toMatchObject({ cache: "MISS", text: "v2" });
  });

  it("does not share a missing page", async () => {
    const site = setup(html);
    site.respondWith(404);
    await site.page("/news/no-such-item");
    expect((await site.page("/news/no-such-item")).cache).toBeNull();
    expect(site.calls()).toBe(2);
  });

  it("does not share a page that sets a cookie", async () => {
    const site = setup({ ...html, "Set-Cookie": "sid=1" });
    await site.page("/");
    expect((await site.page("/")).cache).toBeNull();
    expect(site.calls()).toBe(2);
  });
});
