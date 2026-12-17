import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'error';

const BASE =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.78rem] font-bold whitespace-nowrap before:size-1.5 before:rounded-full before:bg-current before:content-['']";
const TONE: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted',
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  error: 'bg-danger-soft text-danger',
};

/** Small status label with a coloured dot: `<app-badge tone="success">Done</app-badge>`. */
@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: `<ng-content />`,
})
export class BadgeComponent {
  readonly tone = input<Tone>('neutral');
  protected readonly classes = computed(() => `${BASE} ${TONE[this.tone()]}`);
}
