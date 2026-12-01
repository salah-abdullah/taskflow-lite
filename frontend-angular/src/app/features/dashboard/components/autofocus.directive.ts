import { AfterViewInit, Directive, ElementRef, inject } from '@angular/core';

/** Moves focus to the host element once it is rendered (e.g. first field of a dialog). */
@Directive({ selector: '[appAutofocus]', standalone: true })
export class AutofocusDirective implements AfterViewInit {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  ngAfterViewInit() {
    this.el.nativeElement.focus();
  }
}
