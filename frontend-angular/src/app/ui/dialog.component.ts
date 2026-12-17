import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  input,
  output,
  viewChild,
} from '@angular/core';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let nextId = 0;

/**
 * Material 3 modal dialog: scrim, title, body (default slot) and actions (`<div slot="actions">`).
 * Esc and scrim click emit `closed`; Tab is trapped inside; focus returns to the opener on destroy.
 * Render it with `@if` and let the parent own the open state.
 */
@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
    '(document:keydown.tab)': 'onTab($event)',
  },
  template: `
    <div
      class="fixed inset-0 z-1000 grid place-items-center bg-black/32 p-4"
      role="presentation"
      (click)="onScrimClick($event)"
    >
      <div
        #dialog
        class="flex max-h-[calc(100dvh-32px)] w-full max-w-[560px] flex-col gap-4 overflow-auto rounded-[28px] bg-surface p-6 text-fg shadow-elev-3 focus:outline-none"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
      >
        <h2 class="m-0 text-2xl font-medium" [id]="titleId">{{ title() }}</h2>
        <ng-content />
        <div class="flex justify-end gap-2"><ng-content select="[slot=actions]" /></div>
      </div>
    </div>
  `,
})
export class DialogComponent implements AfterViewInit, OnDestroy {
  readonly title = input.required<string>();
  readonly closed = output<void>();

  protected readonly titleId = `ui-dialog-title-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');
  private readonly opener = document.activeElement as HTMLElement | null;

  ngAfterViewInit() {
    // A projected field may already hold focus (autofocus); otherwise focus the dialog itself.
    const el = this.dialog().nativeElement;
    if (!el.contains(document.activeElement)) el.focus();
  }

  ngOnDestroy() {
    this.opener?.focus?.();
  }

  /** A method, not an inline `a && b`: a template handler returning false cancels submit events. */
  protected onScrimClick(event: Event) {
    if (event.target === event.currentTarget) this.closed.emit();
  }

  protected onTab(event: Event) {
    const e = event as KeyboardEvent;
    const el = this.dialog().nativeElement;
    const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) {
      e.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === el)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    } else if (!el.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }
}
