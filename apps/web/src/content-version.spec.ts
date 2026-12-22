import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { contentVersionReader, VERSION_SECONDS, VERSION_STALE_SECONDS } from "./content-version";

function source() {
  let version = "a";
  let fails = false;
  let calls = 0;
  return {
    calls: () => calls,
    change(next: string) {
      version = next;
    },
    fail() {
      fails = true;
    },
    async load() {
      calls += 1;
      if (fails) throw new Error("API unavailable");
      return Response.json({ version });
    },
  };
}

describe("contentVersionReader", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks the API once per window", async () => {
    const api = source();
    const readVersion = contentVersionReader();
    const read = () => readVersion(() => api.load());
    expect(await read()).toBe("a");
    api.change("b");
    expect(await read()).toBe("a");
    expect(api.calls()).toBe(1);

    vi.advanceTimersByTime(VERSION_SECONDS * 1000);
    expect(await read()).toBe("b");
    expect(api.calls()).toBe(2);
  });

  it("asks again in the background, once, while the last version is recent", async () => {
    const api = source();
    const pending: Promise<unknown>[] = [];
    const ctx = { waitUntil: (work: Promise<unknown>) => void pending.push(work) };
    const readVersion = contentVersionReader();
    const read = () => readVersion(() => api.load(), ctx);
    await read();
    api.change("b");
    vi.advanceTimersByTime(VERSION_SECONDS * 1000);
    expect(await Promise.all([read(), read()])).toEqual(["a", "a"]);
    expect(pending).toHaveLength(1);
    await Promise.all(pending);
    expect(await read()).toBe("b");

    api.change("c");
    vi.advanceTimersByTime(VERSION_STALE_SECONDS * 1000);
    expect(await read()).toBe("c");
  });

  it("keeps the last version while the API cannot answer", async () => {
    const api = source();
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const readVersion = contentVersionReader();
    const read = () => readVersion(() => api.load());
    await read();
    api.fail();
    vi.advanceTimersByTime(VERSION_SECONDS * 1000);
    expect(await read()).toBe("a");
    expect(await read()).toBe("a");
    expect(api.calls()).toBe(2);
    expect(logged).toHaveBeenCalledOnce();
    logged.mockRestore();
  });
});
