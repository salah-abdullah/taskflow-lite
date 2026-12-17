import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BackendSwitchComponent } from './backend-switch.component';
import { LoginHeroComponent } from './login-hero.component';
import { AuthErrors, AuthMode, apiErrorMessage, validateAuth } from './login.validation';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, BackendSwitchComponent, LoginHeroComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="relative grid min-h-dvh grid-cols-1 overflow-hidden before:pointer-events-none before:absolute before:-start-[120px] before:-top-40 before:size-[420px] before:rounded-full before:bg-[#6366f1] before:opacity-35 before:blur-[90px] before:content-[''] after:pointer-events-none after:absolute after:-end-[140px] after:-bottom-[180px] after:size-[420px] after:rounded-full after:bg-[#a855f7] after:opacity-35 after:blur-[90px] after:content-[''] lg:grid-cols-[minmax(440px,1fr)_1.15fr] lg:before:hidden lg:after:hidden"
    >
      <main class="relative z-1 flex items-center justify-center p-5">
        <div
          class="flex w-full max-w-[410px] animate-rise flex-col gap-[22px] rounded-[22px] border border-line bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] px-[22px] py-7 shadow-[0_20px_50px_rgba(15,23,42,0.12)] backdrop-blur-[14px] lg:max-w-[400px] lg:gap-[26px] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none"
        >
          <div class="flex items-center gap-2.5 text-[1.15rem] font-extrabold">
            <span
              class="grid size-9 place-items-center rounded-[10px] bg-[linear-gradient(135deg,var(--primary),#7c3aed)] text-[1.1rem] text-white shadow-[0_6px_16px_-4px_rgba(99,102,241,0.6)]"
              >✓</span
            >
            TaskFlow
          </div>

          <div>
            <h1 class="text-[1.65rem] leading-[1.25] font-bold tracking-[-0.01em] lg:text-[2rem]">
              {{ mode() === 'login' ? 'Welcome back 👋' : 'Create your account' }}
            </h1>
            <p class="mt-1.5 text-muted">
              {{
                mode() === 'login'
                  ? 'Sign in to continue with your projects and tasks'
                  : 'Start organizing your work in under a minute'
              }}
            </p>
          </div>

          <form class="flex flex-col gap-3.5" novalidate [formGroup]="form" (ngSubmit)="submit()">
            @if (mode() === 'register') {
              <label class="group/field mb-0 block">
                <span
                  class="mx-0.5 mb-1.5 flex items-baseline justify-between text-[0.82rem] font-bold tracking-[0.01em] text-fg transition-colors duration-200 group-focus-within/field:text-primary"
                  >Name</span
                >
                <span
                  class="group/ctl relative flex h-[52px] items-center gap-2.5 overflow-hidden rounded-[14px] border-[1.5px] border-line bg-surface-2 px-1.5 transition-[border-color,box-shadow,background-color] duration-200 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-[linear-gradient(90deg,var(--primary),#7c3aed,#ec4899)] after:transition-transform after:duration-[450ms] after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[''] focus-within:border-primary focus-within:bg-surface focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)] focus-within:after:scale-x-100 has-[input[aria-invalid=true]]:border-danger"
                >
                  <span
                    class="grid size-[38px] flex-none place-items-center rounded-[10px] bg-surface text-muted transition-[background-color,color,transform] duration-[250ms] group-focus-within/ctl:bg-[linear-gradient(135deg,var(--primary),#7c3aed)] group-focus-within/ctl:text-white group-focus-within/ctl:[transform:rotate(-8deg)_scale(1.06)]"
                    ><svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0" /></svg
                  ></span>
                  <input
                    class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 shadow-none outline-none placeholder:text-muted placeholder:opacity-60"
                    type="text"
                    formControlName="name"
                    autocomplete="name"
                    placeholder="Your full name"
                    maxlength="100"
                    required
                    [attr.aria-invalid]="errors().name ? 'true' : null"
                    [attr.aria-describedby]="errors().name ? 'err-name' : null"
                  />
                </span>
                @if (errors().name; as msg) {
                  <span
                    class="mx-0.5 mt-1.5 text-[0.78rem] font-semibold text-danger"
                    id="err-name"
                    role="alert"
                    >{{ msg }}</span
                  >
                }
              </label>
            }
            <label class="group/field mb-0 block">
              <span
                class="mx-0.5 mb-1.5 flex items-baseline justify-between text-[0.82rem] font-bold tracking-[0.01em] text-fg transition-colors duration-200 group-focus-within/field:text-primary"
                >Email</span
              >
              <span
                class="group/ctl relative flex h-[52px] items-center gap-2.5 overflow-hidden rounded-[14px] border-[1.5px] border-line bg-surface-2 px-1.5 transition-[border-color,box-shadow,background-color] duration-200 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-[linear-gradient(90deg,var(--primary),#7c3aed,#ec4899)] after:transition-transform after:duration-[450ms] after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[''] focus-within:border-primary focus-within:bg-surface focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)] focus-within:after:scale-x-100 has-[input[aria-invalid=true]]:border-danger"
              >
                <span
                  class="grid size-[38px] flex-none place-items-center rounded-[10px] bg-surface text-muted transition-[background-color,color,transform] duration-[250ms] group-focus-within/ctl:bg-[linear-gradient(135deg,var(--primary),#7c3aed)] group-focus-within/ctl:text-white group-focus-within/ctl:[transform:rotate(-8deg)_scale(1.06)]"
                  ><svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" /></svg
                ></span>
                <input
                  class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 shadow-none outline-none placeholder:text-muted placeholder:opacity-60"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  maxlength="150"
                  required
                  [attr.aria-invalid]="errors().email ? 'true' : null"
                  [attr.aria-describedby]="errors().email ? 'err-email' : null"
                />
              </span>
              @if (errors().email; as msg) {
                <span
                  class="mx-0.5 mt-1.5 text-[0.78rem] font-semibold text-danger"
                  id="err-email"
                  role="alert"
                  >{{ msg }}</span
                >
              }
            </label>
            <label class="group/field mb-0 block">
              <span
                class="mx-0.5 mb-1.5 flex items-baseline justify-between text-[0.82rem] font-bold tracking-[0.01em] text-fg transition-colors duration-200 group-focus-within/field:text-primary"
                >Password
                @if (mode() === 'register') {
                  <em class="text-[0.74rem] font-medium text-muted not-italic"
                    >{{ form.controls.password.value.length }}/8+ characters</em
                  >
                }
              </span>
              <span
                class="group/ctl relative flex h-[52px] items-center gap-2.5 overflow-hidden rounded-[14px] border-[1.5px] border-line bg-surface-2 px-1.5 transition-[border-color,box-shadow,background-color] duration-200 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-[linear-gradient(90deg,var(--primary),#7c3aed,#ec4899)] after:transition-transform after:duration-[450ms] after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[''] focus-within:border-primary focus-within:bg-surface focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)] focus-within:after:scale-x-100 has-[input[aria-invalid=true]]:border-danger"
              >
                <span
                  class="grid size-[38px] flex-none place-items-center rounded-[10px] bg-surface text-muted transition-[background-color,color,transform] duration-[250ms] group-focus-within/ctl:bg-[linear-gradient(135deg,var(--primary),#7c3aed)] group-focus-within/ctl:text-white group-focus-within/ctl:[transform:rotate(-8deg)_scale(1.06)]"
                  ><svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg
                ></span>
                <input
                  class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 shadow-none outline-none placeholder:text-muted placeholder:opacity-60"
                  [type]="showPass() ? 'text' : 'password'"
                  formControlName="password"
                  [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
                  maxlength="72"
                  placeholder="••••••••"
                  required
                  [attr.aria-invalid]="errors().password ? 'true' : null"
                  [attr.aria-describedby]="errors().password ? 'err-password' : null"
                />
                <button
                  type="button"
                  class="grid size-10 flex-none cursor-pointer place-items-center rounded-[10px] border-0 bg-transparent text-muted hover:bg-surface hover:text-fg"
                  (click)="showPass.set(!showPass())"
                  [attr.aria-label]="showPass() ? 'Hide password' : 'Show password'"
                >
                  @if (showPass()) {
                    <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                      <path
                        d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.1 6.1A17 17 0 0 0 2 12s4 7 10 7a9.7 9.7 0 0 0 4-.9"
                      />
                    </svg>
                  } @else {
                    <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  }
                </button>
              </span>
              @if (errors().password; as msg) {
                <span
                  class="mx-0.5 mt-1.5 text-[0.78rem] font-semibold text-danger"
                  id="err-password"
                  role="alert"
                  >{{ msg }}</span
                >
              }
            </label>

            @if (errorMsg()) {
              <div
                class="animate-shake rounded-ctl bg-danger-soft px-3 py-2.5 text-[0.9rem] text-danger"
                role="alert"
              >
                {{ errorMsg() }}
              </div>
            }
            @if (infoMsg()) {
              <div
                class="rounded-ctl bg-success-soft px-3 py-2.5 text-[0.9rem] text-success"
                role="status"
              >
                {{ infoMsg() }}
              </div>
            }

            <button
              class="relative flex h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-[linear-gradient(135deg,var(--primary),#7c3aed)] text-base font-bold text-white shadow-[0_8px_20px_rgba(99,102,241,0.35)] transition-[transform,box-shadow,opacity] duration-[120ms] enabled:hover:-translate-y-px enabled:hover:shadow-[0_12px_26px_rgba(99,102,241,0.45)] enabled:active:translate-y-px disabled:cursor-progress disabled:opacity-75"
              type="submit"
              [disabled]="loading()"
            >
              @if (loading()) {
                <span
                  class="size-[18px] animate-[spin_0.7s_linear_infinite] rounded-full border-[2.5px] border-white/40 border-t-white"
                ></span>
              }
              {{ loading() ? 'One moment…' : mode() === 'login' ? 'Sign in' : 'Create account' }}
            </button>
          </form>

          <p class="text-center text-[0.92rem] text-muted">
            {{ mode() === 'login' ? "Don't have an account?" : 'Already have an account?' }}
            <button
              type="button"
              class="ms-1 cursor-pointer border-0 bg-transparent p-0 font-bold text-primary hover:underline"
              (click)="setMode(mode() === 'login' ? 'register' : 'login')"
            >
              {{ mode() === 'login' ? 'Create one' : 'Sign in' }}
            </button>
          </p>

          <app-backend-switch />
        </div>
      </main>

      <app-login-hero />
    </div>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly mode = signal<AuthMode>('login');
  readonly loading = signal(false);
  readonly showPass = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly infoMsg = signal<string | null>(null);
  /** Field messages only appear after the first submit attempt, so typing is not nagged. */
  readonly submitted = signal(false);

  readonly form = this.fb.group({ name: '', email: '', password: '' });

  setMode(mode: AuthMode) {
    this.mode.set(mode);
    this.submitted.set(false);
    this.errorMsg.set(null);
    this.infoMsg.set(null);
  }

  errors(): AuthErrors {
    return this.submitted() ? validateAuth(this.mode(), this.form.getRawValue()) : {};
  }

  submit() {
    this.submitted.set(true);
    if (Object.keys(this.errors()).length) return;
    const { name, email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.errorMsg.set(null);
    this.infoMsg.set(null);
    if (this.mode() === 'register') {
      this.auth.register({ name, email, password }).subscribe({
        next: () => {
          this.loading.set(false);
          this.mode.set('login');
          this.infoMsg.set('Account created successfully. You can now sign in.');
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.errorMsg.set(apiErrorMessage(err, 'Could not create the account'));
        },
      });
      return;
    }
    this.auth.login({ email, password }).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/dashboard']);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMsg.set(apiErrorMessage(err, 'Invalid email or password'));
      },
    });
  }
}
