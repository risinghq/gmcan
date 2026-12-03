import { Injectable, signal } from "@angular/core";

const SHOWN_FOR_MS = 4000;

export interface ToastMessage {
  id: number;
  text: string;
}

/** One message at a time: a new one replaces the current one and restarts the timer. */
@Injectable({ providedIn: "root" })
export class ToastService {
  private readonly current = signal<ToastMessage | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private shown = 0;

  readonly message = this.current.asReadonly();

  show(text: string): void {
    clearTimeout(this.timer);
    this.shown += 1;
    this.current.set({ id: this.shown, text });
    this.timer = setTimeout(() => this.current.set(null), SHOWN_FOR_MS);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}
