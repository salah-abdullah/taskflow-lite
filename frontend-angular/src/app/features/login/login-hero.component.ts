import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Decorative marketing panel next to the auth form. */
@Component({
  selector: 'app-login-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'auth-hero', 'aria-hidden': 'true' },
  template: `
    <div class="hero-copy">
      <h2>All your tasks, in one organized place.</h2>
      <p>Simple project and task tracking for you and your team.</p>
    </div>
    <ul class="hero-list">
      <li>Organize work into projects</li>
      <li>Track status and priority</li>
      <li>Pick up where you left off</li>
    </ul>
  `,
})
export class LoginHeroComponent {}
