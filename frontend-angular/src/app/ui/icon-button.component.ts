import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Material 3 icon button (round, 40px). Project an `<svg>` and always set `aria-label`:
 * `<button appIconButton aria-label="Close"><svg>…</svg></button>`.
 */
@Component({
  selector: 'button[appIconButton], a[appIconButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-variant]': 'variant()' },
  styles: `
    :host {
      position: relative;
      display: inline-grid;
      place-items: center;
      width: 40px;
      height: 40px;
      padding: 0;
      overflow: hidden;
      border: 1px solid transparent;
      border-radius: var(--md-sys-shape-full);
      background: transparent;
      color: var(--md-sys-color-on-surface-variant);
      cursor: pointer;
    }
    :host::before {
      content: '';
      position: absolute;
      inset: 0;
      background: currentColor;
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--md-sys-motion-standard);
    }
    :host(:hover)::before {
      opacity: var(--md-sys-state-hover);
    }
    :host(:focus-visible)::before,
    :host(:active)::before {
      opacity: var(--md-sys-state-focus);
    }
    :host(:disabled) {
      opacity: 0.38;
      cursor: not-allowed;
      pointer-events: none;
    }
    :host([data-variant='tonal']) {
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    :host([data-variant='outlined']) {
      border-color: var(--md-sys-color-outline-variant);
    }
    :host([data-variant='danger']) {
      color: var(--md-sys-color-error);
    }
    ::ng-deep :host svg {
      width: 22px;
      height: 22px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  template: `<ng-content />`,
})
export class IconButtonComponent {
  readonly variant = input<
    'standard' | 'tonal' | 'outlined' | 'danger',
    '' | 'standard' | 'tonal' | 'outlined' | 'danger'
  >('standard', { alias: 'appIconButton', transform: (v) => v || 'standard' });
}
