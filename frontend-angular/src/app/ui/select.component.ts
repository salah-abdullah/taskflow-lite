import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { OUTLINED_FIELD_STYLES } from './field-styles';

let nextId = 0;

export interface SelectOption {
  value: string | number;
  label: string;
}

/**
 * Material 3 outlined select built on the native `<select>` (keyboard + mobile pickers for free).
 * Option values may be strings or numbers; the control gets the original value back.
 */
@Component({
  selector: 'app-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true },
  ],
  styles: [
    OUTLINED_FIELD_STYLES,
    `
      select.control {
        appearance: none;
        padding-inline-end: 40px;
        cursor: pointer;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 12px center;
        background-size: 20px;
      }
      :host-context([dir='rtl']) select.control {
        background-position: left 12px center;
      }
    `,
  ],
  template: `
    <div class="box" [class.invalid]="!!error()">
      <select
        class="control floated"
        [id]="id"
        [disabled]="disabled()"
        [attr.aria-invalid]="error() ? 'true' : null"
        [attr.aria-describedby]="error() ? supportId : null"
        (change)="onSelect($event)"
        (blur)="onTouched()"
      >
        @for (o of options(); track o.value; let i = $index) {
          <option [value]="i" [selected]="o.value === value()">{{ o.label }}</option>
        }
      </select>
      <label [for]="id">{{ label() }}</label>
    </div>
    @if (error(); as msg) {
      <div class="support error" [id]="supportId" role="alert">{{ msg }}</div>
    }
  `,
})
export class SelectComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  readonly error = input<string | null | undefined>('');

  protected readonly id = `ui-select-${nextId++}`;
  protected readonly supportId = `${this.id}-support`;
  protected readonly value = signal<string | number | null>(null);
  protected readonly disabled = signal(false);

  private onChange: (v: string | number | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected onSelect(event: Event) {
    const v = this.options()[Number((event.target as HTMLSelectElement).value)]?.value ?? null;
    this.value.set(v);
    this.onChange(v);
  }

  writeValue(v: string | number | null) {
    this.value.set(v);
  }
  registerOnChange(fn: (v: string | number | null) => void) {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean) {
    this.disabled.set(isDisabled);
  }
}
