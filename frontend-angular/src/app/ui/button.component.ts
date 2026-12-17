import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger';

const BASE =
  // state layer: hover / focus / pressed tint in the text colour
  'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full border text-sm font-semibold tracking-[0.01em] whitespace-nowrap no-underline select-none cursor-pointer ' +
  'transition-[box-shadow,background-color] duration-200 ease-m3 ' +
  "before:pointer-events-none before:absolute before:inset-0 before:bg-current before:opacity-0 before:transition-opacity before:duration-200 before:ease-m3 before:content-[''] " +
  'hover:before:opacity-8 focus-visible:before:opacity-12 active:before:opacity-12 ' +
  'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-38 aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:opacity-38';

const VARIANT: Record<ButtonVariant, string> = {
  filled: 'border-transparent bg-primary text-white hover:shadow-elev-1',
  tonal: 'border-transparent bg-primary-soft text-primary',
  outlined: 'border-line text-primary',
  text: 'border-transparent text-primary',
  danger: 'border-transparent text-danger',
};

/**
 * Material 3 button. Put it on a native element so type/disabled/href keep working:
 * `<button appButton="outlined" type="button">Cancel</button>`, `<a appButton routerLink="/x">`.
 * Variants: filled (default), tonal, outlined, text, danger (text in the error colour).
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()', '[attr.data-variant]': 'variant()' },
  template: `<ng-content />`,
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant, ButtonVariant | ''>('filled', {
    alias: 'appButton',
    transform: (v) => v || 'filled',
  });
  readonly size = input<'md' | 'sm'>('md');

  protected readonly classes = computed(() => {
    const v = this.variant();
    const small = this.size() === 'sm';
    // text and danger buttons keep a 12px inset at both sizes
    const padding = v === 'text' || v === 'danger' ? 'px-3' : small ? 'px-4' : 'px-6';
    return `${BASE} ${small ? 'min-h-8' : 'min-h-10'} ${padding} ${VARIANT[v]}`;
  });
}
