import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from './button.component';
import { DialogComponent } from './dialog.component';

/** Material 3 confirmation dialog: a question with Cancel and a (possibly destructive) action. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [DialogComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    p {
      margin: 0;
      color: var(--md-sys-color-on-surface-variant);
      overflow-wrap: anywhere;
    }
  `,
  template: `
    <app-dialog [title]="title()" (closed)="cancelled.emit()">
      <p>{{ message() }}</p>
      <div slot="actions">
        <button appButton="text" type="button" (click)="cancelled.emit()">Cancel</button>
        <button
          [appButton]="tone() === 'danger' ? 'danger' : 'filled'"
          type="button"
          (click)="confirmed.emit()"
        >
          {{ confirmLabel() }}
        </button>
      </div>
    </app-dialog>
  `,
})
export class ConfirmDialogComponent {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirm');
  readonly tone = input<'default' | 'danger'>('default');
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
