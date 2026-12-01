import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-modal-actions',
  standalone: true,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-actions">
      <button class="btn btn-ghost" type="button" (click)="cancelled.emit()">Cancel</button>
      <button class="btn btn-primary" type="submit" [disabled]="disabled()">
        {{ saving() ? 'Saving…' : 'Save' }}
      </button>
    </div>
  `,
})
export class ModalActionsComponent {
  readonly saving = input(false);
  readonly disabled = input(false);
  readonly cancelled = output<void>();
}
