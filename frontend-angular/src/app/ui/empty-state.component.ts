import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Placeholder for empty lists. Projected content (usually a button) goes under the hint. */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col items-center gap-2 px-4 py-8 text-center text-muted' },
  template: `
    @if (icon()) {
      <span class="text-[2.5rem] leading-none" aria-hidden="true">{{ icon() }}</span>
    }
    <b class="text-[1.05rem] text-fg">{{ title() }}</b>
    @if (hint()) {
      <span>{{ hint() }}</span>
    }
    <ng-content />
  `,
})
export class EmptyStateComponent {
  readonly icon = input('');
  readonly title = input.required<string>();
  readonly hint = input('');
}
