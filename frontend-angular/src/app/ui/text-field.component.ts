import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  forwardRef,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { OUTLINED_FIELD_STYLES } from './field-styles';

let nextId = 0;

/**
 * Material 3 outlined text field with floating label, supporting text and error message.
 * Works with forms: `<app-text-field label="Email" type="email" formControlName="email" [error]="msg" />`.
 * Show the error only when you want it visible (e.g. after submit); `[error]` also sets aria-invalid.
 */
@Component({
  selector: 'app-text-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TextFieldComponent),
      multi: true,
    },
  ],
  styles: OUTLINED_FIELD_STYLES,
  template: `
    <div class="box" [class.invalid]="!!error()">
      @if (multiline()) {
        <textarea
          #control
          class="control"
          placeholder=" "
          [rows]="rows()"
          [id]="id"
          [value]="value()"
          [disabled]="disabled()"
          [required]="required()"
          [attr.autocomplete]="autocomplete() || null"
          [attr.maxlength]="maxlength()"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-describedby]="error() || hint() ? supportId : null"
          (input)="onInput($event)"
          (blur)="onTouched()"
        ></textarea>
      } @else {
        <input
          #control
          class="control"
          placeholder=" "
          [type]="type()"
          [id]="id"
          [value]="value()"
          [disabled]="disabled()"
          [required]="required()"
          [attr.autocomplete]="autocomplete() || null"
          [attr.maxlength]="maxlength()"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-describedby]="error() || hint() ? supportId : null"
          (input)="onInput($event)"
          (blur)="onTouched()"
        />
      }
      <label [for]="id">{{ label() }}</label>
    </div>
    @if (error(); as msg) {
      <div class="support error" [id]="supportId" role="alert">{{ msg }}</div>
    } @else if (hint()) {
      <div class="support" [id]="supportId">{{ hint() }}</div>
    }
  `,
})
export class TextFieldComponent implements ControlValueAccessor, AfterViewInit {
  private readonly control = viewChild<ElementRef<HTMLElement>>('control');

  ngAfterViewInit() {
    if (this.autofocus()) this.control()?.nativeElement.focus();
  }

  readonly label = input.required<string>();
  readonly type = input<'text' | 'email' | 'password' | 'search' | 'tel' | 'url'>('text');
  readonly hint = input('');
  readonly error = input<string | null | undefined>('');
  readonly autocomplete = input('');
  readonly maxlength = input<number | null>(null);
  readonly required = input(false);
  /** Renders a `<textarea>` instead of an `<input>`. */
  readonly multiline = input(false);
  readonly rows = input(3);
  /** Moves focus to the field once rendered (first field of a dialog). */
  readonly autofocus = input(false);

  protected readonly id = `ui-field-${nextId++}`;
  protected readonly supportId = `${this.id}-support`;
  protected readonly value = signal('');
  protected readonly disabled = signal(false);

  private onChange: (v: string) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected onInput(event: Event) {
    const v = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.value.set(v);
    this.onChange(v);
  }

  writeValue(v: string | null) {
    this.value.set(v ?? '');
  }
  registerOnChange(fn: (v: string) => void) {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean) {
    this.disabled.set(isDisabled);
  }
}
