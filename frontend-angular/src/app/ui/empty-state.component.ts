import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Placeholder for empty lists. Projected content (usually a button) goes under the hint. */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 32px 16px;
      text-align: center;
      color: var(--md-sys-color-on-surface-variant);
    }
    .icon {
      font-size: 2.5rem;
      line-height: 1;
    }
    b {
      color: var(--md-sys-color-on-surface);
      font-size: 1.05rem;
    }
  `,
  template: `
    @if (icon()) {
      <span class="icon" aria-hidden="true">{{ icon() }}</span>
    }
    <b>{{ title() }}</b>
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
