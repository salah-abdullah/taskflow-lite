import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const BASE =
  "relative inline-flex min-h-8 flex-none cursor-pointer items-center gap-2 overflow-hidden rounded-lg border px-3 text-sm font-semibold whitespace-nowrap before:pointer-events-none before:absolute before:inset-0 before:bg-current before:opacity-0 before:content-[''] hover:before:opacity-8 focus-visible:before:opacity-12 disabled:pointer-events-none disabled:opacity-38";
const OFF = 'border-line bg-transparent text-muted';
const ON = "border-transparent bg-primary-soft text-primary after:-order-1 after:content-['✓']";

/** Material 3 filter chip (toggle): `<button appChip [selected]="on" (click)="toggle()">Done</button>`. */
@Component({
  selector: 'button[appChip]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'selected()',
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class ChipComponent {
  readonly selected = input(false);
  protected readonly classes = computed(() => `${BASE} ${this.selected() ? ON : OFF}`);
}
