import { AsyncLocalStorage } from "node:async_hooks";

import { Timing } from "@gmcan/contracts/timing";

/** Follows the D1 calls of one request. Parallel calls overlap, so it times the spans in which any call is open. */
class DatabaseTiming {
  private readonly timing = new Timing();
  private open = 0;
  private openedAt = 0;
  private firstAt = 0;
  private waited = 0;
  private calls = 0;
  private rounds = 0;

  async track<T>(run: () => Promise<T>): Promise<T> {
    if (this.open === 0) {
      this.openedAt = this.timing.now();
      if (this.rounds === 0) this.firstAt = this.openedAt;
      this.rounds += 1;
    }
    this.open += 1;
    this.calls += 1;
    try {
      return await run();
    } finally {
      this.open -= 1;
      if (this.open === 0) this.waited += this.timing.now() - this.openedAt;
    }
  }

  toHeader(): string {
    if (this.calls > 0) {
      const note = `${this.calls} calls in ${this.rounds} rounds`;
      this.timing.add({ name: "db", start: this.firstAt, duration: this.waited, note });
    }
    return this.timing.toHeader();
  }
}

const current = new AsyncLocalStorage<DatabaseTiming>();

/** Runs a D1 call as part of the current request's database time. */
export function trackDatabase<T>(run: () => Promise<T>): Promise<T> {
  const timing = current.getStore();
  return timing ? timing.track(run) : run();
}

/** Runs `next` and returns the Server-Timing value of what it waited on. */
export async function timeRequest(next: () => Promise<void>): Promise<string> {
  const timing = new DatabaseTiming();
  await current.run(timing, next);
  return timing.toHeader();
}
