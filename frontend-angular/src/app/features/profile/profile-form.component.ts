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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  name?: string;
  email?: string;
}

/** "Personal information" form: edits name/email and reports the saved profile upward. */
@Component({
  selector: 'app-profile-form',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .settings {
      padding: 22px;
    }
    .settings h2 {
      margin: 0;
      font-size: 1.1rem;
    }
    .settings .hint {
      margin: 2px 0 18px;
      color: var(--muted);
      font-size: 0.9rem;
    }
    .form-grid {
      display: grid;
      gap: 16px;
      grid-template-columns: 1fr;
    }
    @media (min-width: 700px) {
      .form-grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    .input[aria-invalid='true'] {
      border-color: var(--danger);
    }
    .err {
      color: var(--danger);
      font-size: 0.82rem;
      font-weight: 600;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin-top: 20px;
    }
    .saved {
      color: var(--success);
      font-weight: 600;
      font-size: 0.9rem;
    }
  `,
  template: `
    <section class="card settings" aria-labelledby="edit-title">
      <h2 id="edit-title">Personal information</h2>
      <p class="hint">Update the name and email shown on your account.</p>

      <form novalidate [formGroup]="form" (ngSubmit)="save()">
        <div class="form-grid">
          <label class="field">
            <span>Name</span>
            <input
              class="input"
              type="text"
              autocomplete="name"
              maxlength="100"
              required
              formControlName="name"
              [attr.aria-invalid]="errors().name ? 'true' : null"
              [attr.aria-describedby]="errors().name ? 'err-name' : null"
            />
            @if (errors().name; as msg) {
              <span class="err" id="err-name" role="alert">{{ msg }}</span>
            }
          </label>
          <label class="field">
            <span>Email</span>
            <input
              class="input"
              type="email"
              autocomplete="email"
              maxlength="150"
              required
              formControlName="email"
              [attr.aria-invalid]="errors().email ? 'true' : null"
              [attr.aria-describedby]="errors().email ? 'err-email' : null"
            />
            @if (errors().email; as msg) {
              <span class="err" id="err-email" role="alert">{{ msg }}</span>
            }
          </label>
        </div>

        @if (serverError(); as msg) {
          <p class="err" role="alert">{{ msg }}</p>
        }

        <div class="actions">
          <button class="btn btn-primary" type="submit" [disabled]="!canSave()">
            {{ saving() ? 'Saving…' : 'Save changes' }}
          </button>
          <button
            class="btn btn-ghost"
            type="button"
            [disabled]="!dirty() || saving()"
            (click)="reset()"
          >
            Reset
          </button>
          <span class="saved" role="status">{{ saved() ? 'Changes saved ✓' : '' }}</span>
        </div>
      </form>
    </section>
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
