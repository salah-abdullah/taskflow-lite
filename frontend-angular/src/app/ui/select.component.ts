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
      }
      /* a real element, so the colour follows the theme (a data-URI background could not) */
      .chevron {
        position: absolute;
        inset-inline-end: 12px;
        top: 50%;
        width: 20px;
        height: 20px;
        transform: translateY(-50%);
        fill: none;
        stroke: var(--md-sys-color-on-surface-variant);
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
        pointer-events: none;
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
      <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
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
