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
  template: `
    <a
      class="fixed start-2 top-2 z-2000 -translate-y-[200%] rounded-full bg-primary px-4 py-2.5 font-semibold text-white no-underline focus:translate-y-0"
      href="#main"
      (click)="focusMain($event)"
      >Skip to content</a
    >
    <div
      class="min-h-dvh bg-[radial-gradient(900px_380px_at_85%_-80px,color-mix(in_srgb,var(--primary)_12%,transparent),transparent_70%),var(--bg)]"
    >
      <app-topbar
        [backendLabel]="config.target() === 'nest' ? 'Nest.js' : 'Spring Boot'"
        [menuOpen]="sidebarOpen()"
        (menuToggle)="sidebarOpen.set(!sidebarOpen())"
        (logout)="logout()"
      />
      <app-nav-sidebar [open]="sidebarOpen()" (dismiss)="sidebarOpen.set(false)" />
      <main
        id="main"
        class="mx-auto flex max-w-[1200px] flex-col gap-4 px-3 pt-4 pb-10 focus:outline-none sm:px-5 sm:pt-6 sm:pb-12 lg:ms-(--sidebar-w) lg:me-0 lg:max-w-none lg:gap-5 lg:px-8 lg:pt-7 lg:pb-14 lg:*:max-w-[1100px] 2xl:*:max-w-[1280px]"
        tabindex="-1"
      >
        <router-outlet />
      </main>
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
