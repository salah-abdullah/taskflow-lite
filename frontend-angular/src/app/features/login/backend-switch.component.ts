import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { BackendTarget, RuntimeConfigService } from '../../core/services/runtime-config.service';

/** Pill toggle that picks which API (Nest.js / Spring Boot) the app talks to. */
@Component({
  selector: 'app-backend-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex items-center justify-between gap-2.5 border-t border-line pt-4' },
  template: `
    <span class="text-[0.82rem] font-semibold text-muted">Server</span>
    <div
      class="flex gap-0.5 rounded-full border border-line bg-surface-2 p-[3px]"
      role="group"
      aria-label="Backend server"
    >
      @for (o of options; track o.value) {
        <button
          type="button"
          class="rounded-full border-0 px-3 py-1.5 text-[0.8rem] font-semibold transition-all duration-150"
          [class]="
            config.target() === o.value
              ? 'bg-primary text-white shadow-[0_2px_8px_rgba(99,102,241,0.4)]'
              : 'bg-transparent text-muted'
          "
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
