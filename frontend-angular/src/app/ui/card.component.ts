import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Material 3 card: `elevated` (default), `filled` or `outlined`. Content is projected as is. */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-variant]': 'variant()' },
  styles: `
    :host {
      display: block;
      padding: 16px;
      border-radius: var(--md-sys-shape-md);
      background: var(--md-sys-color-surface);
      color: var(--md-sys-color-on-surface);
    }
    :host([data-variant='elevated']) {
      box-shadow: var(--md-sys-elevation-1);
    }
    :host([data-variant='filled']) {
      background: var(--md-sys-color-surface-variant);
    }
    :host([data-variant='outlined']) {
      border: 1px solid var(--md-sys-color-outline-variant);
    }
  `,
  template: `<ng-content />`,
})
export class CardComponent {
  readonly variant = input<'elevated' | 'filled' | 'outlined'>('elevated');
}
