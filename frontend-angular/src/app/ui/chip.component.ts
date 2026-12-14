import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Material 3 filter chip (toggle): `<button appChip [selected]="on" (click)="toggle()">Done</button>`. */
@Component({
  selector: 'button[appChip]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'selected()',
    '[attr.data-selected]': 'selected()',
  },
  styles: `
    :host {
      position: relative;
      flex: none;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 32px;
      padding: 0 12px;
      overflow: hidden;
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: var(--md-sys-shape-sm);
      background: transparent;
      color: var(--md-sys-color-on-surface-variant);
      font-weight: 600;
      font-size: 0.875rem;
      white-space: nowrap;
      cursor: pointer;
    }
    :host::before {
      content: '';
      position: absolute;
      inset: 0;
      background: currentColor;
      opacity: 0;
      pointer-events: none;
    }
    :host(:hover)::before {
      opacity: var(--md-sys-state-hover);
    }
    :host(:focus-visible)::before {
      opacity: var(--md-sys-state-focus);
    }
    :host([data-selected='true']) {
      border-color: transparent;
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    :host([data-selected='true'])::after {
      content: '✓';
      order: -1;
    }
    :host(:disabled) {
      opacity: 0.38;
      pointer-events: none;
    }
  `,
  template: `<ng-content />`,
})
export class ChipComponent {
  readonly selected = input(false);
}
