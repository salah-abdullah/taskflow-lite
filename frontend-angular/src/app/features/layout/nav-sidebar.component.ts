import { Component, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

const LINK =
  'relative flex w-full items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 text-start text-inherit no-underline transition-[background-color,transform] duration-150 hover:bg-surface-2';
const ACTIVE =
  "bg-primary-soft! font-bold text-fg before:absolute before:inset-s-[-14px] before:inset-y-2.5 before:w-1 before:rounded-r-sm before:bg-brand before:content-[''] hover:bg-primary-soft!";

interface NavItem {
  path: string;
  title: string;
  hint: string;
  icon: string;
  adminOnly?: boolean;
}

const ITEMS: NavItem[] = [
  {
    path: '/dashboard',
    title: 'Dashboard',
    hint: 'Overview of your work',
    icon: 'M3 4.5A1.5 1.5 0 0 1 4.5 3h4A1.5 1.5 0 0 1 10 4.5v6A1.5 1.5 0 0 1 8.5 12h-4A1.5 1.5 0 0 1 3 10.5zM14 4.5A1.5 1.5 0 0 1 15.5 3h4A1.5 1.5 0 0 1 21 4.5v2A1.5 1.5 0 0 1 19.5 8h-4A1.5 1.5 0 0 1 14 6.5zM14 13.5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5zM3 17.5A1.5 1.5 0 0 1 4.5 16h4a1.5 1.5 0 0 1 1.5 1.5v2A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5z',
  },
  {
    path: '/projects',
    title: 'Projects',
    hint: 'Create and manage',
    icon: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  },
  {
    path: '/tasks',
    title: 'Tasks',
    hint: 'List and board',
    icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9',
  },
  {
    path: '/users',
    title: 'Users',
    hint: 'Manage roles',
    icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    adminOnly: true,
  },
];

@Component({
  selector: 'app-nav-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  host: { class: 'contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-x-0 top-(--header-h) bottom-0 z-35 bg-[rgba(15,23,42,0.45)] lg:hidden"
        role="presentation"
        (click)="dismiss.emit()"
      ></div>
    }
    <aside
      class="fixed start-0 top-(--header-h) bottom-0 z-40 flex w-[min(86vw,var(--sidebar-w))] flex-col gap-4 overflow-y-auto border-e border-line bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] px-3.5 py-5 transition-transform duration-[220ms] ease-[ease] lg:w-(--sidebar-w) lg:translate-x-0 lg:bg-surface"
      [class]="open() ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex items-center justify-between px-1.5">
        <span class="text-[0.72rem] font-bold tracking-[0.08em] text-muted uppercase">Menu</span>
      </div>
      <nav aria-label="Main">
        <ul class="m-0 flex list-none flex-col gap-0.5 p-0">
          @for (item of visibleItems(); track item.path) {
            <li>
              <a
                class="${LINK}"
                [routerLink]="item.path"
                routerLinkActive="${ACTIVE}"
                ariaCurrentWhenActive="page"
                (click)="dismiss.emit()"
              >
                <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                  <path [attr.d]="item.icon" />
                </svg>
                <span class="flex min-w-0 flex-col">
                  <b
                    class="overflow-hidden [font-weight:inherit] text-ellipsis whitespace-nowrap"
                    >{{ item.title }}</b
                  >
                  <small
                    class="overflow-hidden font-normal text-ellipsis whitespace-nowrap text-muted"
                    >{{ item.hint }}</small
                  >
                </span>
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

  protected readonly visibleItems = () => ITEMS.filter((i) => !i.adminOnly || this.auth.isAdmin());
}
