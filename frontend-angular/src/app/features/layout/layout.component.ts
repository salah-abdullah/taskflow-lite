import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { RuntimeConfigService } from '../../core/services/runtime-config.service';
import { DashboardStore } from '../dashboard/dashboard.store';
import { ToastComponent } from '../dashboard/components/toast.component';
import { TopbarComponent } from '../dashboard/components/topbar.component';
import { NavSidebarComponent } from './nav-sidebar.component';

/** Signed-in shell: top bar, left navigation and the routed page. */
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [AsyncPipe, RouterOutlet, TopbarComponent, NavSidebarComponent, ToastComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-shell">
      <app-topbar
        [backendLabel]="config.target() === 'nest' ? 'Nest.js' : 'Spring Boot'"
        [menuOpen]="sidebarOpen()"
        (menuToggle)="sidebarOpen.set(!sidebarOpen())"
        (logout)="logout()"
      />
      <app-nav-sidebar [open]="sidebarOpen()" (dismiss)="sidebarOpen.set(false)" />
      <main class="content"><router-outlet /></main>
      <app-toast [message]="store.toast$ | async" />
    </div>
  `,
})
export class LayoutComponent {
  readonly store = inject(DashboardStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly config = inject(RuntimeConfigService);

  readonly sidebarOpen = signal(false);

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
