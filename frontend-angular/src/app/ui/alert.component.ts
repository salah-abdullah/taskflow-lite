import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type AlertTone = 'info' | 'success' | 'warning' | 'error';

const BASE = 'block rounded-lg px-4 py-3 text-[0.9rem]';
const TONE: Record<AlertTone, string> = {
  info: 'bg-surface-2 text-fg',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  error: 'bg-danger-soft text-danger',
};

/** Inline banner for form/page level messages. `error` is announced assertively, others politely. */
@Component({
  selector: 'app-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.role]': 'role()', '[class]': 'classes()' },
  template: `<ng-content />`,
})
export class AlertComponent {
  readonly tone = input<AlertTone>('info');
  protected readonly role = computed(() => (this.tone() === 'error' ? 'alert' : 'status'));
  protected readonly classes = computed(() => `${BASE} ${TONE[this.tone()]}`);
}
