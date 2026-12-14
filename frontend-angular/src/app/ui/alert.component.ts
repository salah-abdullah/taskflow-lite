import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Inline banner for form/page level messages. `error` is announced assertively, others politely. */
@Component({
  selector: 'app-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'role()',
    '[attr.data-tone]': 'tone()',
  },
  styles: `
    :host {
      display: block;
      padding: 12px 16px;
      border-radius: var(--md-sys-shape-sm);
      font-size: 0.9rem;
      background: var(--md-sys-color-surface-variant);
      color: var(--md-sys-color-on-surface);
    }
    :host([data-tone='error']) {
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-error);
    }
    :host([data-tone='success']) {
      background: var(--md-sys-color-success-container);
      color: var(--md-sys-color-success);
    }
    :host([data-tone='warning']) {
      background: var(--md-sys-color-warning-container);
      color: var(--md-sys-color-warning);
    }
  `,
  template: `<ng-content />`,
})
export class AlertComponent {
  readonly tone = input<'info' | 'success' | 'warning' | 'error'>('info');
  protected readonly role = computed(() => (this.tone() === 'error' ? 'alert' : 'status'));
}
