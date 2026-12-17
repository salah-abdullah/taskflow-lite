import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { fieldControl, fieldLabel, fieldSupport } from './field-styles';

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
  host: { class: 'block' },
  template: `
    <div class="relative">
      <select
        [class]="controlClass()"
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
      <svg
        class="pointer-events-none absolute end-3 top-1/2 size-5 -translate-y-1/2 fill-none stroke-muted stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
      <label [for]="id" [class]="labelClass()">{{ label() }}</label>
    </div>
    @if (error(); as msg) {
      <div [class]="supportClass" [id]="supportId" role="alert">{{ msg }}</div>
    }
  `,
})
export class SelectComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  readonly error = input<string | null | undefined>('');

  protected readonly controlClass = computed(() =>
    fieldControl(!!this.error(), 'cursor-pointer appearance-none pe-10'),
  );
  protected readonly labelClass = computed(() => fieldLabel(!!this.error(), true));
  protected readonly supportClass = fieldSupport(true);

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
