/** The response header that tells the next Worker, and the browser's network panel, where a request waited. */
export const TIMING_HEADER = "Server-Timing";

interface Step {
  name: string;
  /** Milliseconds from the start of the request to the start of the step. */
  start: number;
  duration: number;
  note?: string;
}

function format({ name, start, duration, note }: Step): string {
  const quoted = note ? `;desc="${note}"` : "";
  return `${name};dur=${duration.toFixed(1)};start=${start.toFixed(1)}${quoted}`;
}

/** Reads the steps of a header written by `Timing`. */
export function parseTiming(header: string | null): Step[] {
  const steps = (header ?? "").matchAll(/([\w.-]+);dur=([\d.]+);start=([\d.]+)(?:;desc="([^"]*)")?/g);
  return Array.from(steps, ([, name = "", duration, start, note]) => ({
    name,
    start: Number(start),
    duration: Number(duration),
    note,
  }));
}

/**
 * Collects the named steps of one request. A Worker's clock advances only while it waits, so a step shows
 * waiting and not computing: the caller's step around the whole Worker holds both.
 */
export class Timing {
  private readonly startedAt = performance.now();
  private readonly steps: Step[] = [];

  now(): number {
    return performance.now() - this.startedAt;
  }

  add(step: Step): void {
    this.steps.push(step);
  }

  async measure<T>(name: string, run: () => Promise<T>): Promise<T> {
    const start = this.now();
    try {
      return await run();
    } finally {
      this.add({ name, start, duration: this.now() - start });
    }
  }

  /** Measures a call to another Worker and adds the steps it reports as `name.step`. */
  async measureResponse(name: string, run: () => Promise<Response>): Promise<Response> {
    const start = this.now();
    const response = await this.measure(name, run);
    for (const step of parseTiming(response.headers.get(TIMING_HEADER))) {
      this.add({ ...step, name: `${name}.${step.name}`, start: start + step.start });
    }
    return response;
  }

  /** The steps so far, closed by the total. */
  toHeader(): string {
    return [...this.steps, { name: "total", start: 0, duration: this.now() }].map(format).join(", ");
  }
}
