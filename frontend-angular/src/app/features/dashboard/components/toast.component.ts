import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-toast',
  standalone: true,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-host" aria-live="polite">
      @if (message(); as msg) {
        <div class="toast" role="alert">{{ msg }}</div>
      }
    </div>
  `,
})
export class ToastComponent {
  readonly message = input<string | null>(null);
}
