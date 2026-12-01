import { Component, HostListener, input, output, ChangeDetectionStrategy } from '@angular/core';

/** Backdrop + dialog frame with a title and close button; the form is projected in. */
@Component({
  selector: 'app-modal-shell',
  standalone: true,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="modal-backdrop"
      role="presentation"
      (click)="$event.target === $event.currentTarget && closed.emit()"
    >
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h2>{{ title() }}</h2>
          <button
            class="btn btn-ghost btn-sm btn-icon"
            type="button"
            (click)="closed.emit()"
            aria-label="Close"
          >
            <svg viewBox="0 0 24 24" class="ico"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <ng-content />
      </div>
    </div>
  `,
})
export class ModalShellComponent {
  readonly title = input.required<string>();
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closed.emit();
  }
}
