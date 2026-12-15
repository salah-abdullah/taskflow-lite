import { Component, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-nav-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    a.project-item {
      text-decoration: none;
      color: inherit;
    }
  `,
  template: `
    @if (open()) {
      <div class="backdrop" role="presentation" (click)="dismiss.emit()"></div>
    }
    <aside class="sidebar" [class.open]="open()">
      <div class="side-head"><span class="side-title">Menu</span></div>
      <nav aria-label="Main">
        <ul class="project-list">
          <li>
            <a
              class="project-item"
              routerLink="/dashboard"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              (click)="dismiss.emit()"
            >
              <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                <rect x="3" y="3" width="7" height="9" rx="1.5" />
                <rect x="14" y="3" width="7" height="5" rx="1.5" />
                <rect x="14" y="12" width="7" height="9" rx="1.5" />
                <rect x="3" y="16" width="7" height="5" rx="1.5" />
              </svg>
              <span class="project-text"><b>Dashboard</b><small>Overview of your work</small></span>
            </a>
          </li>
          <li>
            <a
              class="project-item"
              routerLink="/projects"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              (click)="dismiss.emit()"
            >
              <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                <path
                  d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
                />
              </svg>
              <span class="project-text"><b>Projects</b><small>Create and manage</small></span>
            </a>
          </li>
          <li>
            <a
              class="project-item"
              routerLink="/tasks"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              (click)="dismiss.emit()"
            >
              <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                <path d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9" />
              </svg>
              <span class="project-text"><b>Tasks</b><small>List and board</small></span>
            </a>
          </li>
          @if (auth.isAdmin()) {
            <li>
              <a
                class="project-item"
                routerLink="/users"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                (click)="dismiss.emit()"
              >
                <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                  <path
                    d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"
                  />
                </svg>
                <span class="project-text"><b>Users</b><small>Manage roles</small></span>
              </a>
            </li>
          }
        </ul>
      </nav>
    </aside>
  `,
})
export class NavSidebarComponent {
  protected readonly auth = inject(AuthService);
  readonly open = input(false);
  readonly dismiss = output<void>();
}
