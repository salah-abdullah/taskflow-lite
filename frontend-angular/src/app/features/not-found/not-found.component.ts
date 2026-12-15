import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ButtonComponent } from '../../ui';

/** Unknown URL: say so (instead of silently redirecting) and offer the way back. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: grid;
      min-height: 100dvh;
      place-items: center;
      padding: 24px;
      text-align: center;
    }
    .code {
      margin: 0;
      font-size: 4rem;
      font-weight: 700;
      line-height: 1;
      color: var(--md-sys-color-primary);
    }
    h1 {
      margin: 12px 0 8px;
      font-size: 1.5rem;
    }
    p {
      margin: 0 0 24px;
      color: var(--md-sys-color-on-surface-variant);
    }
  `,
  template: `
    <main>
      <p class="code" aria-hidden="true">404</p>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or has moved.</p>
      <a appButton [routerLink]="auth.signedIn() ? '/dashboard' : '/login'">
        {{ auth.signedIn() ? 'Back to the dashboard' : 'Go to sign in' }}
      </a>
    </main>
  `,
})
export class NotFoundComponent {
  protected readonly auth = inject(AuthService);
}
