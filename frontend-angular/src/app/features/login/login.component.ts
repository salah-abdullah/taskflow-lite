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
    <div class="auth-page">
      <main class="auth-main">
        <div class="auth-card">
          <div class="brand"><span class="brand-logo">✓</span> TaskFlow</div>

          <div class="auth-head">
            <h1>{{ mode() === 'login' ? 'Welcome back 👋' : 'Create your account' }}</h1>
            <p>
              {{
                mode() === 'login'
                  ? 'Sign in to continue with your projects and tasks'
                  : 'Start organizing your work in under a minute'
              }}
            </p>
          </div>

          <form class="form-stack" novalidate [formGroup]="form" (ngSubmit)="submit()">
            @if (mode() === 'register') {
              <label class="field">
                <span class="field-lbl">Name</span>
                <span class="control">
                  <span class="tile"
                    ><svg viewBox="0 0 24 24" class="ico">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0" /></svg
                  ></span>
                  <input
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
                  <span class="field-err" id="err-name" role="alert">{{ msg }}</span>
                }
              </label>
            }
            <label class="field">
              <span class="field-lbl">Email</span>
              <span class="control">
                <span class="tile"
                  ><svg viewBox="0 0 24 24" class="ico">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" /></svg
                ></span>
                <input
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
                <span class="field-err" id="err-email" role="alert">{{ msg }}</span>
              }
            </label>
            <label class="field">
              <span class="field-lbl"
                >Password
                @if (mode() === 'register') {
                  <em>{{ form.controls.password.value.length }}/8+ characters</em>
                }
              </span>
              <span class="control">
                <span class="tile"
                  ><svg viewBox="0 0 24 24" class="ico">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg
                ></span>
                <input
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
                  class="eye"
                  (click)="showPass.set(!showPass())"
                  [attr.aria-label]="showPass() ? 'Hide password' : 'Show password'"
                >
                  @if (showPass()) {
                    <svg viewBox="0 0 24 24" class="ico">
                      <path
                        d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.1 6.1A17 17 0 0 0 2 12s4 7 10 7a9.7 9.7 0 0 0 4-.9"
                      />
                    </svg>
                  } @else {
                    <svg viewBox="0 0 24 24" class="ico">
                      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  }
                </button>
              </span>
              @if (errors().password; as msg) {
                <span class="field-err" id="err-password" role="alert">{{ msg }}</span>
              }
            </label>

            @if (errorMsg()) {
              <div class="alert alert-error" role="alert">{{ errorMsg() }}</div>
            }
            @if (infoMsg()) {
              <div class="alert alert-info" role="status">{{ infoMsg() }}</div>
            }

            <button class="btn-auth" type="submit" [disabled]="loading()">
              @if (loading()) {
                <span class="spinner"></span>
              }
              {{ loading() ? 'One moment…' : mode() === 'login' ? 'Sign in' : 'Create account' }}
            </button>
          </form>

          <p class="switch">
            {{ mode() === 'login' ? "Don't have an account?" : 'Already have an account?' }}
            <button
              type="button"
              class="link"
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
