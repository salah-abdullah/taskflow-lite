import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export type BackendTarget = 'nest' | 'spring';

const BACKEND_URLS: Record<BackendTarget, string> = environment.backends;

@Injectable({ providedIn: 'root' })
export class RuntimeConfigService {
  readonly target = signal<BackendTarget>(
    (localStorage.getItem('taskflow_backend') as BackendTarget) || 'nest',
  );

  baseUrl(): string {
    return BACKEND_URLS[this.target()];
  }

  setTarget(next: BackendTarget): void {
    this.target.set(next);
    localStorage.setItem('taskflow_backend', next);
  }
}
