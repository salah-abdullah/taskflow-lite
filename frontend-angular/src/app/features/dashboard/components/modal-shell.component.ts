import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  input,
  output,
  viewChild,
  ChangeDetectionStrategy,
} from '@angular/core';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let nextId = 0;

/** Backdrop + dialog frame with a title and close button; the form is projected in. */
@Component({
  selector: 'app-modal-shell',
  standalone: true,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-backdrop" role="presentation" (click)="onBackdropClick($event)">
      <div
        #dialog
        class="modal"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
      >
        <div class="modal-head">
          <h2 [id]="titleId">{{ title() }}</h2>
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
export class ModalShellComponent implements AfterViewInit, OnDestroy {
  readonly title = input.required<string>();
  readonly closed = output<void>();

  readonly titleId = `modal-title-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');
  private readonly opener = document.activeElement as HTMLElement | null;

  ngAfterViewInit() {
    // A projected field may already have claimed focus (appAutofocus); otherwise focus the dialog.
    const dialog = this.dialog().nativeElement;
    if (!dialog.contains(document.activeElement)) dialog.focus();
  }

  ngOnDestroy() {
    // Return focus to whatever opened the dialog.
    this.opener?.focus?.();
  }

  /**
   * A method, not an inline `a && b`: Angular calls preventDefault() when a template handler
   * evaluates to false, which cancelled the Save button's form submit for clicks inside the dialog.
   */
  onBackdropClick(event: Event) {
    if (event.target === event.currentTarget) this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closed.emit();
  }

  /** Keep Tab / Shift+Tab cycling inside the dialog. */
  @HostListener('document:keydown.tab', ['$event'])
  onTab(event: Event) {
    const e = event as KeyboardEvent;
    const dialog = this.dialog().nativeElement;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialog)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    } else if (!dialog.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }
}
