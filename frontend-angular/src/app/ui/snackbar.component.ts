import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Material 3 snackbar. The live region is always in the DOM so screen readers announce the
 * message when it appears. The parent decides when to clear `message` (timer, action, …).
 */
@Component({
  selector: 'app-snackbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'pointer-events-none fixed inset-x-4 bottom-4 z-1100 flex justify-center',
  },
  template: `
    <div [attr.aria-live]="kind() === 'error' ? 'assertive' : 'polite'">
      @if (message(); as msg) {
        <div
          class="pointer-events-auto flex min-w-[min(344px,100%)] max-w-[560px] items-center gap-3 rounded-sm bg-[#1e293b] px-4 py-3.5 text-sm text-[#f1f5f9] shadow-elev-3"
          [attr.role]="kind() === 'error' ? 'alert' : 'status'"
        >
          <span class="flex-1">{{ msg }}</span>
          @if (actionLabel(); as label) {
            <button
              class="cursor-pointer rounded-sm border-0 bg-transparent px-2 py-1 font-bold text-[#a5b4fc]"
              type="button"
              (click)="action.emit()"
            >
              {{ label }}
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class SnackbarComponent {
  readonly message = input<string | null>(null);
  readonly actionLabel = input('');
  /** Errors are announced immediately (role=alert); everything else politely. */
  readonly kind = input<'info' | 'success' | 'error'>('info');
  readonly action = output<void>();
}
