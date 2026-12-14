import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger';

/**
 * Material 3 button. Put it on a native element so type/disabled/href keep working:
 * `<button appButton="outlined" type="button">Cancel</button>`, `<a appButton routerLink="/x">`.
 * Variants: filled (default), tonal, outlined, text, danger (text in the error colour).
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-variant]': 'variant()', '[attr.data-size]': 'size()' },
  styles: `
    :host {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 40px;
      padding: 0 24px;
      overflow: hidden;
      border: 1px solid transparent;
      border-radius: var(--md-sys-shape-full);
      font-weight: 600;
      font-size: 0.875rem;
      letter-spacing: 0.01em;
      white-space: nowrap;
      text-decoration: none;
      cursor: pointer;
      user-select: none;
      transition:
        box-shadow var(--md-sys-motion-standard),
        background var(--md-sys-motion-standard);
    }
    :host([data-size='sm']) {
      min-height: 32px;
      padding: 0 16px;
    }
    /* state layer: hover / focus / pressed tint in the text colour */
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
    :host(:focus-visible)::before {
      opacity: var(--md-sys-state-focus);
    }
    :host(:active)::before {
      opacity: var(--md-sys-state-pressed);
    }
    :host(:disabled),
    :host([aria-disabled='true']) {
      opacity: 0.38;
      cursor: not-allowed;
      pointer-events: none;
    }
    :host([data-variant='filled']) {
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
    }
    :host([data-variant='filled']:hover) {
      box-shadow: var(--md-sys-elevation-1);
    }
    :host([data-variant='tonal']) {
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
    }
    :host([data-variant='outlined']) {
      border-color: var(--md-sys-color-outline-variant);
      color: var(--md-sys-color-primary);
    }
    :host([data-variant='text']) {
      padding: 0 12px;
      color: var(--md-sys-color-primary);
    }
    :host([data-variant='danger']) {
      padding: 0 12px;
      color: var(--md-sys-color-error);
    }
  `,
  template: `<ng-content />`,
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant, ButtonVariant | ''>('filled', {
    alias: 'appButton',
    transform: (v) => v || 'filled',
  });
  readonly size = input<'md' | 'sm'>('md');
}
