import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Material 3 snackbar. The live region is always in the DOM so screen readers announce the
 * message when it appears. The parent decides when to clear `message` (timer, action, …).
 */
@Component({
  selector: 'app-snackbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      position: fixed;
      inset-inline: 16px;
      bottom: 16px;
      z-index: 1100;
      display: flex;
      justify-content: center;
      pointer-events: none;
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: min(344px, 100%);
      max-width: 560px;
      padding: 14px 16px;
      border-radius: var(--md-sys-shape-xs);
      background: var(--md-sys-color-inverse-surface);
      color: var(--md-sys-color-inverse-on-surface);
      box-shadow: var(--md-sys-elevation-3);
      font-size: 0.875rem;
      pointer-events: auto;
    }
    .msg {
      flex: 1;
    }
    button {
      border: 0;
      background: none;
      padding: 4px 8px;
      border-radius: var(--md-sys-shape-xs);
      color: #a5b4fc;
      font-weight: 700;
      cursor: pointer;
    }
  `,
  template: `
    <div aria-live="polite">
      @if (message(); as msg) {
        <div class="bar" role="status">
          <span class="msg">{{ msg }}</span>
          @if (actionLabel(); as label) {
            <button type="button" (click)="action.emit()">{{ label }}</button>
          }
        </div>
      }
    </div>
  `,
})
export class SnackbarComponent {
  readonly message = input<string | null>(null);
  readonly actionLabel = input('');
  readonly action = output<void>();
}
