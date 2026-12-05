import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BackendTarget, RuntimeConfigService } from '../../core/services/runtime-config.service';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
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

          <div class="backend">
            <span>Server</span>
            <div class="pill-group" role="group" aria-label="Backend server">
              <button
                type="button"
                [class.active]="config.target() === 'nest'"
                (click)="onBackendChange('nest')"
              >
                Nest.js
              </button>
              <button
                type="button"
                [class.active]="config.target() === 'spring'"
                (click)="onBackendChange('spring')"
              >
                Spring Boot
              </button>
            </div>
          </div>
        </div>
      </main>

      <aside class="auth-hero" aria-hidden="true">
        <div class="hero-copy">
          <h2>All your tasks, in one organized place.</h2>
          <p>Simple project and task tracking for you and your team.</p>
        </div>
        <ul class="hero-list">
          <li>Organize work into projects</li>
          <li>Track status and priority</li>
          <li>Pick up where you left off</li>
        </ul>
      </aside>
    </div>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly config = inject(RuntimeConfigService);

  mode = signal<'login' | 'register'>('login');
  loading = signal(false);
  showPass = signal(false);
  errorMsg = signal<string | null>(null);
  infoMsg = signal<string | null>(null);
  /** Field messages only appear after the first submit attempt, so typing is not nagged. */
  submitted = signal(false);

  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({ name: '', email: '', password: '' });

  onBackendChange(target: BackendTarget) {
    if (target === this.config.target()) return;
    // A session belongs to one backend: end it (revoked on the old one) before switching.
    this.auth.logout();
    this.config.setTarget(target);
  }

  setMode(mode: 'login' | 'register') {
    this.mode.set(mode);
    this.submitted.set(false);
    this.errorMsg.set(null);
    this.infoMsg.set(null);
  }

  /** Mirrors the backend rules (name <= 100, email <= 150, password 8-72 on sign-up). */
  errors(): { name?: string; email?: string; password?: string } {
    if (!this.submitted()) return {};
    const errs: { name?: string; email?: string; password?: string } = {};
    const { name, email, password } = this.form.getRawValue();
    const register = this.mode() === 'register';
    if (register && !name.trim()) errs.name = 'Enter your name.';
    if (!email.trim()) errs.email = 'Enter your email.';
    else if (!EMAIL_RE.test(email.trim())) errs.email = 'Enter a valid email address.';
    if (!password) errs.password = 'Enter your password.';
    else if (register && password.length < 8) errs.password = 'Use at least 8 characters.';
    return errs;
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
        error: (err) => {
          this.loading.set(false);
          this.errorMsg.set(err?.error?.messages?.[0] || 'Could not create the account');
        },
      });
      return;
    }
    this.auth.login({ email, password }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.messages?.[0] || 'Invalid email or password');
      },
    });
  }
}
