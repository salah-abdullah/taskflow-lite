import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type IconButtonVariant = 'standard' | 'tonal' | 'outlined' | 'danger';

const BASE =
  "relative inline-grid size-10 cursor-pointer place-items-center overflow-hidden rounded-full border p-0 before:pointer-events-none before:absolute before:inset-0 before:bg-current before:opacity-0 before:transition-opacity before:duration-200 before:ease-m3 before:content-[''] hover:before:opacity-8 focus-visible:before:opacity-12 active:before:opacity-12 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-38 " +
  '[&_svg:not(.ico)]:size-[22px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-2 [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]';

const VARIANT: Record<IconButtonVariant, string> = {
  standard: 'border-transparent bg-transparent text-muted',
  tonal: 'border-transparent bg-primary-soft text-primary',
  outlined: 'border-line bg-transparent text-muted',
  danger: 'border-transparent bg-transparent text-danger',
};

/**
 * Material 3 icon button (round, 40px). Project an `<svg>` and always set `aria-label`:
 * `<button appIconButton aria-label="Close"><svg>…</svg></button>`.
 */
@Component({
  selector: 'button[appIconButton], a[appIconButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: `<ng-content />`,
})
export class IconButtonComponent {
  readonly variant = input<IconButtonVariant, '' | IconButtonVariant>('standard', {
    alias: 'appIconButton',
    transform: (v) => v || 'standard',
  });

  protected readonly classes = computed(() => `${BASE} ${VARIANT[this.variant()]}`);
}
