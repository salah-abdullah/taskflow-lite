import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type CardVariant = 'elevated' | 'filled' | 'outlined';

const BASE = 'block rounded-xl text-fg';
const VARIANT: Record<CardVariant, string> = {
  elevated: 'bg-surface shadow-elev-1',
  filled: 'bg-surface-2',
  outlined: 'border border-line bg-surface',
};

/** Material 3 card: `elevated` (default), `filled` or `outlined`. Content is projected as is. */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: `<ng-content />`,
})
export class CardComponent {
  readonly variant = input<CardVariant>('elevated');
  /** Tailwind padding class; `p-0` for tables and lists that run edge to edge. */
  readonly pad = input('p-4');
  protected readonly classes = computed(() => `${BASE} ${this.pad()} ${VARIANT[this.variant()]}`);
}
