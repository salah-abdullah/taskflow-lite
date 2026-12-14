import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { ButtonComponent } from '../../../ui';

/** Cancel / Save row at the bottom of a dialog form (the Save button submits the form). */
@Component({
  selector: 'app-modal-actions',
  standalone: true,
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 8px;
    }
  `,
  template: `
    <button appButton="text" type="button" (click)="cancelled.emit()">Cancel</button>
    <button appButton type="submit" [disabled]="disabled()">
      {{ saving() ? 'Saving…' : 'Save' }}
    </button>
  `,
})
export class ModalActionsComponent {
  readonly saving = input(false);
  readonly disabled = input(false);
  readonly cancelled = output<void>();
}
