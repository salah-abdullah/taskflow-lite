import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ButtonComponent } from '../../ui';

/** Unknown URL: say so (instead of silently redirecting) and offer the way back. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-h-dvh place-items-center p-6 text-center' },
  template: `
    <main>
      <p class="text-[4rem] leading-none font-bold text-primary" aria-hidden="true">404</p>
      <h1 class="mt-3 mb-2 text-2xl font-bold">Page not found</h1>
      <p class="mb-6 text-muted">The page you are looking for does not exist or has moved.</p>
      <a appButton [routerLink]="auth.signedIn() ? '/dashboard' : '/login'">
        {{ auth.signedIn() ? 'Back to the dashboard' : 'Go to sign in' }}
      </a>
    </main>
  `,
})
export class NotFoundComponent {
  protected readonly auth = inject(AuthService);
}
