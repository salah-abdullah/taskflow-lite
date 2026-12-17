import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Material 3 linear progress. Omit `value` (or pass null) for the indeterminate animation. */
@Component({
  selector: 'app-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    class: 'relative block h-1 overflow-hidden rounded-full bg-primary-soft',
    '[attr.aria-label]': 'label()',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'clamped()',
  },
  template: `<div
    class="h-full rounded-[inherit] bg-primary transition-[width] duration-200 ease-m3"
    [class]="
      clamped() === null
        ? 'w-2/5 animate-[ui-slide_1.4s_ease-in-out_infinite] motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-50'
        : ''
    "
    [style.width.%]="clamped()"
  ></div>`,
})
export class ProgressComponent {
  readonly value = input<number | null>(null);
  readonly label = input('Progress');
  protected readonly clamped = computed(() => {
    const v = this.value();
    return v === null ? null : Math.min(100, Math.max(0, v));
  });
}
