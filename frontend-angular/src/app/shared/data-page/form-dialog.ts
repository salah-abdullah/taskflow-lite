import { signal } from '@angular/core';
import { Observable } from 'rxjs';

/**
 * State of one create/edit dialog, shared by every resource page.
 * `editing` is the record being edited (null = creating a new one).
 */
export class FormDialog<T> {
  readonly open = signal(false);
  readonly saving = signal(false);
  readonly editing = signal<T | null>(null);

  show(item: T | null = null) {
    this.editing.set(item);
    this.open.set(true);
  }

  close() {
    this.open.set(false);
    this.editing.set(null);
    this.saving.set(false);
  }

  /** Runs the save request once at a time; closes the dialog when it reports success. */
  submit(request$: Observable<boolean>) {
    if (this.saving()) return;
    this.saving.set(true);
    request$.subscribe((ok) => {
      this.saving.set(false);
      if (ok) this.close();
    });
  }
}
