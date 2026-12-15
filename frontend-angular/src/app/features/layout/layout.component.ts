import { Component, effect, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { RuntimeConfigService } from '../../core/services/runtime-config.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent, SnackbarComponent } from '../../ui';
import { TopbarComponent } from '../dashboard/components/topbar.component';
import { NavSidebarComponent } from './nav-sidebar.component';

/** Signed-in shell: top bar, left navigation, the routed page, and the app-wide toast and confirm. */
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    TopbarComponent,
    NavSidebarComponent,
    SnackbarComponent,
    ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .skip-link {
      position: fixed;
      inset-block-start: 8px;
      inset-inline-start: 8px;
      z-index: 2000;
      padding: 10px 16px;
      border-radius: var(--md-sys-shape-full);
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      font-weight: 600;
      text-decoration: none;
      transform: translateY(-200%);
    }
    .skip-link:focus {
      transform: none;
    }
    main:focus {
      outline: none;
    }
  `,
  template: `
    <a class="skip-link" href="#main" (click)="focusMain($event)">Skip to content</a>
    <div class="app-shell">
      <app-topbar
        [backendLabel]="config.target() === 'nest' ? 'Nest.js' : 'Spring Boot'"
        [menuOpen]="sidebarOpen()"
        (menuToggle)="sidebarOpen.set(!sidebarOpen())"
        (logout)="logout()"
      />
      <app-nav-sidebar [open]="sidebarOpen()" (dismiss)="sidebarOpen.set(false)" />
      <main id="main" class="content" tabindex="-1"><router-outlet /></main>
      <app-snackbar
        [message]="toast.current()?.message ?? null"
        [kind]="toast.current()?.kind ?? 'info'"
        actionLabel="Dismiss"
        (action)="toast.dismiss()"
      />
      @if (confirm.pending(); as pending) {
        <app-confirm-dialog
          [title]="pending.options.title"
          [message]="pending.options.message"
          [confirmLabel]="pending.options.confirmLabel ?? 'Confirm'"
          [tone]="pending.options.tone ?? 'default'"
          (confirmed)="confirm.settle(true)"
          (cancelled)="confirm.settle(false)"
        />
      }
    </div>
  `,
})
export class LayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly config = inject(RuntimeConfigService);
  readonly toast = inject(ToastService);
  readonly confirm = inject(ConfirmService);

  readonly sidebarOpen = signal(false);

  constructor() {
    // The session ended here or in another tab (logout, rejected refresh): leave the shell.
    effect(() => {
      if (!this.auth.signedIn()) void this.router.navigate(['/login']);
    });
  }

  logout() {
    this.auth.logout();
  }

  protected focusMain(event: Event) {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }
}
