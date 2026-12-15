import { Injectable, signal } from '@angular/core';

export type ToastKind = 'info' | 'success' | 'error';

export interface Toast {
  message: string;
  kind: ToastKind;
}

const DURATION_MS: Record<ToastKind, number> = { info: 4000, success: 4000, error: 7000 };

/** App-wide notifications. One toast at a time; a newer one replaces (and restarts) the old. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly current = signal<Toast | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  show(message: string, kind: ToastKind = 'info'): void {
    clearTimeout(this.timer);
    this.current.set({ message, kind });
    this.timer = setTimeout(() => this.dismiss(), DURATION_MS[kind]);
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}
