import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { Profile } from '../../core/models/taskflow.models';

const RING_RADIUS = 38;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .profile {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .hero {
      position: relative;
      overflow: hidden;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 20px;
      padding: 28px;
      color: #fff;
      border-radius: calc(var(--radius) + 6px);
      background: var(--grad, var(--primary));
      box-shadow: var(--shadow-lg, var(--shadow));
    }
    .hero::before,
    .hero::after {
      content: '';
      position: absolute;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.14);
      pointer-events: none;
    }
    .hero::before {
      width: 240px;
      height: 240px;
      inset-inline-end: -70px;
      top: -110px;
    }
    .hero::after {
      width: 160px;
      height: 160px;
      inset-inline-start: -50px;
      bottom: -90px;
      background: rgba(255, 255, 255, 0.09);
    }
    .avatar {
      position: relative;
      z-index: 1;
      width: 92px;
      height: 92px;
      flex: none;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 2.4rem;
      font-weight: 800;
      background: rgba(255, 255, 255, 0.22);
      border: 3px solid rgba(255, 255, 255, 0.6);
      backdrop-filter: blur(6px);
    }
    .who {
      position: relative;
      z-index: 1;
      flex: 1 1 200px;
      min-width: 0;
    }
    .who h1 {
      margin: 0;
      font-size: 1.7rem;
      letter-spacing: -0.02em;
      overflow-wrap: anywhere;
    }
    .who p {
      margin: 2px 0 10px;
      opacity: 0.88;
      overflow-wrap: anywhere;
    }
    .role {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      padding: 3px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
    }
    .ring {
      position: relative;
      width: 96px;
      height: 96px;
      flex: none;
      z-index: 1;
      margin-bottom: 14px;
    }
    .ring svg {
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
    }
    .ring circle {
      fill: none;
      stroke-width: 9;
    }
    .ring .track {
      stroke: rgba(255, 255, 255, 0.25);
    }
    .ring .value {
      stroke: #fff;
      stroke-linecap: round;
      transition: stroke-dashoffset 0.6s ease;
    }
    .ring b {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      font-size: 1.35rem;
    }
    .ring small {
      position: absolute;
      inset-inline: 0;
      bottom: -20px;
      text-align: center;
      font-size: 0.72rem;
      opacity: 0.85;
    }

    .pf-stats {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    @media (min-width: 700px) {
      .pf-stats {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .pf-stat {
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      border-inline-start: 4px solid var(--accent, var(--primary));
    }
    .pf-stat small {
      color: var(--muted);
    }
    .pf-stat b {
      font-size: 1.8rem;
      letter-spacing: -0.03em;
    }
    .pf-stat.pf-todo {
      --accent: var(--muted);
    }
    .pf-stat.pf-progress {
      --accent: var(--warning);
    }
    .pf-stat.pf-done {
      --accent: var(--success);
    }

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

    .state {
      padding: 24px;
      text-align: center;
    }
  `,
  template: `
    <div class="profile">
      @if (error()) {
        <div class="card state" role="alert">Could not load your profile. Please try again.</div>
      } @else if (profile(); as p) {
        <section class="hero" aria-label="Profile">
          <div class="avatar" aria-hidden="true">{{ initial() }}</div>
          <div class="who">
            <h1>{{ p.name }}</h1>
            <p>{{ p.email }}</p>
            <span class="role">{{ p.role }}</span>
          </div>
          <div
            class="ring"
            role="img"
            [attr.aria-label]="'Completion ' + percentDone() + ' percent'"
          >
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle class="track" cx="50" cy="50" [attr.r]="radius" />
              <circle
                class="value"
                cx="50"
                cy="50"
                [attr.r]="radius"
                [attr.stroke-dasharray]="ringLength"
                [attr.stroke-dashoffset]="ringOffset()"
              />
            </svg>
            <b>{{ percentDone() }}%</b>
            <small>completed</small>
          </div>
        </section>

        <section class="pf-stats" aria-label="Statistics">
          <div class="card pf-stat">
            <small>Projects</small><b>{{ p.stats.projects }}</b>
          </div>
          <div class="card pf-stat pf-todo">
            <small>To do</small><b>{{ p.stats.todo }}</b>
          </div>
          <div class="card pf-stat pf-progress">
            <small>In progress</small><b>{{ p.stats.inProgress }}</b>
          </div>
          <div class="card pf-stat pf-done">
            <small>Done</small><b>{{ p.stats.done }}</b>
          </div>
        </section>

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
      } @else {
        <div class="card state" role="status">Loading…</div>
      }
    </div>
  `,
})
export class ProfileComponent {
  private readonly api = inject(ApiService);

  readonly radius = RING_RADIUS;
  readonly ringLength = RING_LENGTH;

  readonly profile = signal<Profile | null>(null);
  readonly error = signal(false);

  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({ name: '', email: '' });
  // Signal views of the controls keep the computed validation/dirty logic below unchanged.
  readonly name = toSignal(this.form.controls.name.valueChanges, { initialValue: '' });
  readonly email = toSignal(this.form.controls.email.valueChanges, { initialValue: '' });
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly serverError = signal('');
  private readonly touched = signal(false);

  readonly initial = computed(() => (this.profile()?.name.trim()[0] ?? '?').toUpperCase());
  readonly percentDone = computed(() => {
    const s = this.profile()?.stats;
    return s && s.totalTasks > 0 ? Math.round((s.done / s.totalTasks) * 100) : 0;
  });
  readonly ringOffset = computed(() => RING_LENGTH * (1 - this.percentDone() / 100));

  readonly dirty = computed(() => {
    const p = this.profile();
    return !!p && (this.name().trim() !== p.name || this.email().trim().toLowerCase() !== p.email);
  });
  readonly errors = computed(() => {
    if (!this.touched()) return {} as { name?: string; email?: string };
    const out: { name?: string; email?: string } = {};
    if (!this.name().trim()) out.name = 'Name is required';
    else if (this.name().trim().length > 100) out.name = 'Name must be at most 100 characters';
    const email = this.email().trim();
    if (!email) out.email = 'Email is required';
    else if (!EMAIL_RE.test(email)) out.email = 'Enter a valid email address';
    return out;
  });
  readonly canSave = computed(() => this.dirty() && !this.saving());

  constructor() {
    this.api.getProfile().subscribe({
      next: (p) => this.load(p),
      error: () => this.error.set(true),
    });
  }

  reset() {
    const p = this.profile();
    if (p) this.load(p);
  }

  save() {
    this.touched.set(true);
    this.saved.set(false);
    this.serverError.set('');
    const p = this.profile();
    if (!p || !this.canSave() || Object.keys(this.errors()).length) return;

    // Send only what changed so an unchanged email can never trigger a conflict.
    const payload: { name?: string; email?: string } = {};
    const name = this.name().trim();
    const email = this.email().trim().toLowerCase();
    if (name !== p.name) payload.name = name;
    if (email !== p.email) payload.email = email;

    this.saving.set(true);
    this.api.updateProfile(payload).subscribe({
      next: (updated) => {
        this.load(updated);
        this.saving.set(false);
        this.saved.set(true);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.serverError.set(this.messageFor(err));
      },
    });
  }

  private load(p: Profile) {
    this.profile.set(p);
    this.form.setValue({ name: p.name, email: p.email });
    this.touched.set(false);
  }

  private messageFor(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 409) return 'That email is already in use.';
      if (err.status === 400) return 'Please check the values and try again.';
    }
    return 'Could not save your changes. Please try again.';
  }
}
