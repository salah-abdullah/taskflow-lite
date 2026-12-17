import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Profile } from '../../core/models/taskflow.models';
import { ApiService } from '../../core/services/api.service';
import { AlertComponent, ButtonComponent, CardComponent, TextFieldComponent } from '../../ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  name?: string;
  email?: string;
}

/** "Personal information" form: edits name/email and reports the saved profile upward. */
@Component({
  selector: 'app-profile-form',
  imports: [
    ReactiveFormsModule,
    AlertComponent,
    ButtonComponent,
    CardComponent,
    TextFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <app-card pad="p-[22px]" variant="outlined" role="region" aria-labelledby="edit-title">
      <h2 class="m-0 text-[1.1rem] font-bold" id="edit-title">Personal information</h2>
      <p class="mt-0.5 mb-[18px] text-[0.9rem] text-muted">
        Update the name and email shown on your account.
      </p>

      <form novalidate [formGroup]="form" (ngSubmit)="save()">
        <div class="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
          <app-text-field
            label="Name"
            autocomplete="name"
            [maxlength]="100"
            [required]="true"
            [error]="errors().name"
            formControlName="name"
          />
          <app-text-field
            label="Email"
            type="email"
            autocomplete="email"
            [maxlength]="150"
            [required]="true"
            [error]="errors().email"
            formControlName="email"
          />
        </div>

        @if (serverError(); as msg) {
          <app-alert class="mt-3" tone="error">{{ msg }}</app-alert>
        }

        <div class="mt-5 flex flex-wrap items-center gap-2.5">
          <button appButton type="submit" [disabled]="!canSave()">
            {{ saving() ? 'Saving…' : 'Save changes' }}
          </button>
          <button
            appButton="outlined"
            type="button"
            [disabled]="!dirty() || saving()"
            (click)="reset()"
          >
            Reset
          </button>
          <span class="text-[0.9rem] font-semibold text-success" role="status">{{
            saved() ? 'Changes saved ✓' : ''
          }}</span>
        </div>
      </form>
    </app-card>
  `,
})
export class ProfileFormComponent {
  private readonly api = inject(ApiService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly profile = input.required<Profile>();
  readonly updated = output<Profile>();

  readonly form = this.fb.group({ name: '', email: '' });
  // Signal views of the controls keep the computed validation/dirty logic below simple.
  private readonly name = toSignal(this.form.controls.name.valueChanges, { initialValue: '' });
  private readonly email = toSignal(this.form.controls.email.valueChanges, { initialValue: '' });

  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly serverError = signal('');
  private readonly touched = signal(false);

  readonly dirty = computed(() => {
    const p = this.profile();
    return this.name().trim() !== p.name || this.email().trim().toLowerCase() !== p.email;
  });
  readonly errors = computed<FieldErrors>(() => {
    if (!this.touched()) return {};
    const out: FieldErrors = {};
    const name = this.name().trim();
    if (!name) out.name = 'Name is required';
    else if (name.length > 100) out.name = 'Name must be at most 100 characters';
    const email = this.email().trim();
    if (!email) out.email = 'Email is required';
    else if (!EMAIL_RE.test(email)) out.email = 'Enter a valid email address';
    return out;
  });
  readonly canSave = computed(() => this.dirty() && !this.saving());

  constructor() {
    // Re-fill the form whenever a (new) profile arrives, on load and after each save.
    effect(() => {
      const p = this.profile();
      this.form.setValue({ name: p.name, email: p.email });
      this.touched.set(false);
    });
  }

  reset() {
    const p = this.profile();
    this.form.setValue({ name: p.name, email: p.email });
    this.touched.set(false);
  }

  save() {
    this.touched.set(true);
    this.saved.set(false);
    this.serverError.set('');
    if (!this.canSave() || Object.keys(this.errors()).length) return;

    // Send only what changed so an unchanged email can never trigger a conflict.
    const p = this.profile();
    const payload: { name?: string; email?: string } = {};
    const name = this.name().trim();
    const email = this.email().trim().toLowerCase();
    if (name !== p.name) payload.name = name;
    if (email !== p.email) payload.email = email;

    this.saving.set(true);
    this.api.updateProfile(payload).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.saved.set(true);
        this.updated.emit(updated);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.serverError.set(messageFor(err));
      },
    });
  }
}

function messageFor(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 409) return 'That email is already in use.';
    if (err.status === 400) return 'Please check the values and try again.';
  }
  return 'Could not save your changes. Please try again.';
}
