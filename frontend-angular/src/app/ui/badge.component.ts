import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'error';

/** Small status label with a coloured dot: `<app-badge tone="success">Done</app-badge>`. */
@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tone]': 'tone()' },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 10px;
      border-radius: var(--md-sys-shape-full);
      font-size: 0.78rem;
      font-weight: 700;
      white-space: nowrap;
      background: var(--md-sys-color-surface-variant);
      color: var(--md-sys-color-on-surface-variant);
    }
    :host::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
    :host([data-tone='primary']) {
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    :host([data-tone='success']) {
      background: var(--md-sys-color-success-container);
      color: var(--md-sys-color-success);
    }
    :host([data-tone='warning']) {
      background: var(--md-sys-color-warning-container);
      color: var(--md-sys-color-warning);
    }
    :host([data-tone='error']) {
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-error);
    }
  `,
  template: `<ng-content />`,
})
export class BadgeComponent {
  readonly tone = input<Tone>('neutral');
}
