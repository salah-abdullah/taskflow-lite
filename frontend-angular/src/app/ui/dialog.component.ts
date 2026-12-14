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
  styles: `
    .scrim {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      padding: 16px;
      background: rgba(0, 0, 0, 0.32);
    }
    .dialog {
      display: flex;
      flex-direction: column;
      gap: 16px;
      width: 100%;
      max-width: 560px;
      max-height: calc(100dvh - 32px);
      overflow: auto;
      padding: 24px;
      border-radius: var(--md-sys-shape-xl);
      background: var(--md-sys-color-surface);
      color: var(--md-sys-color-on-surface);
      box-shadow: var(--md-sys-elevation-3);
    }
    .dialog:focus {
      outline: none;
    }
    h2 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 500;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  `,
  template: `
    <div class="scrim" role="presentation" (click)="onScrimClick($event)">
      <div
        #dialog
        class="dialog"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
      >
        <h2 [id]="titleId">{{ title() }}</h2>
        <ng-content />
        <div class="actions"><ng-content select="[slot=actions]" /></div>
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
