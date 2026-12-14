import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { BackendTarget, RuntimeConfigService } from '../../core/services/runtime-config.service';

/** Pill toggle that picks which API (Nest.js / Spring Boot) the app talks to. */
@Component({
  selector: 'app-backend-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'backend' },
  template: `
    <span>Server</span>
    <div class="pill-group" role="group" aria-label="Backend server">
      @for (o of options; track o.value) {
        <button
          type="button"
          [class.active]="config.target() === o.value"
          (click)="select(o.value)"
        >
          {{ o.label }}
        </button>
      }
    </div>
  `,
})
export class BackendSwitchComponent {
  private readonly auth = inject(AuthService);
  protected readonly config = inject(RuntimeConfigService);

  protected readonly options: { value: BackendTarget; label: string }[] = [
    { value: 'nest', label: 'Nest.js' },
    { value: 'spring', label: 'Spring Boot' },
  ];

  select(target: BackendTarget) {
    if (target === this.config.target()) return;
    // A session belongs to one backend: end it (revoked on the old one) before switching.
    this.auth.logout();
    this.config.setTarget(target);
  }
}
