import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { AlertComponent, BadgeComponent, ButtonComponent } from '../../ui';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { errorMessage } from '../../core/http/error-message';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { httpResource } from '@angular/common/http';
import { debounceTime } from 'rxjs';
import { PagedResponse, User, UserRole } from '../../core/models/taskflow.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { RuntimeConfigService } from '../../core/services/runtime-config.service';
import { DataPageComponent, FilterGroup } from '../../shared/data-page/data-page.component';
import {
  DataCellDirective,
  DataColumn,
  DataTableComponent,
} from '../../shared/data-table/data-table.component';

const EMPTY: PagedResponse<User> = { items: [], page: 1, limit: 10, totalItems: 0, totalPages: 1 };

/** Admin only: list every user and promote or demote them. */
@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    DataPageComponent,
    DataTableComponent,
    DataCellDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-data-page
      title="Users"
      subtitle="Everyone with an account. Promote a user to admin or take admin rights away."
      searchPlaceholder="Search by name or email…"
      [search]="search()"
      [filters]="filters()"
      (searchChange)="onSearch($event)"
      (filterChange)="onRole($event.value)"
    >
      @if (error(); as msg) {
        <app-alert tone="error">{{ msg }}</app-alert>
      }
      <app-data-table
        [columns]="columns"
        [rows]="data().items"
        [loading]="loading()"
        [paging]="data()"
        itemLabel="users"
        emptyIcon="👤"
        emptyTitle="No users found"
        emptyHint="Try a different search or filter"
        (pageChange)="page.set($event)"
      >
        <ng-template appCell="name" let-u>
          <span>{{ u.name }}</span>
          @if (u.id === auth.userId()) {
            <small class="mt-0.5 line-clamp-2 max-w-[520px] font-normal text-muted">You</small>
          }
        </ng-template>
        <ng-template appCell="email" let-u>
          <span class="text-muted">{{ u.email }}</span>
        </ng-template>
        <ng-template appCell="role" let-u>
          <app-badge [tone]="u.role === 'ADMIN' ? 'warning' : 'neutral'">
            {{ u.role === 'ADMIN' ? 'Admin' : 'User' }}
          </app-badge>
        </ng-template>
        <ng-template appCell="actions" let-u>
          @if (u.id !== auth.userId()) {
            <button
              [appButton]="u.role === 'ADMIN' ? 'danger' : 'filled'"
              size="sm"
              type="button"
              [disabled]="busyId() === u.id"
              (click)="toggleRole(u)"
            >
              {{ u.role === 'ADMIN' ? 'Remove admin' : 'Make admin' }}
            </button>
          }
        </ng-template>
      </app-data-table>
    </app-data-page>
  `,
})
export class UsersComponent {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  private readonly config = inject(RuntimeConfigService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly search = signal('');
  readonly roleFilter = signal<UserRole | ''>('');
  readonly page = signal(1);
  /** Search text after a short pause, so each keystroke does not hit the API. */
  private readonly debouncedSearch = toSignal(toObservable(this.search).pipe(debounceTime(250)), {
    initialValue: '',
  });

  /** Re-fetches on its own whenever the page, role, search text or backend target changes. */
  private readonly users = httpResource<PagedResponse<User>>(() => {
    const search = this.debouncedSearch().trim();
    const role = this.roleFilter();
    return {
      url: `${this.config.baseUrl()}/users`,
      params: { page: this.page(), limit: 10, ...(role && { role }), ...(search && { search }) },
    };
  });

  /** The latest page; keeps showing the previous one while the next loads or fails. */
  readonly data = linkedSignal<PagedResponse<User> | undefined, PagedResponse<User>>({
    source: () => (this.users.hasValue() ? this.users.value() : undefined),
    computation: (next, previous) => next ?? previous?.value ?? EMPTY,
  });
  readonly loading = this.users.isLoading;
  readonly error = computed(() => {
    const e = this.users.error();
    return e ? errorMessage(e, 'Could not load users') : null;
  });
  readonly busyId = signal<number | null>(null);

  readonly columns: DataColumn<User>[] = [
    { key: 'name', header: 'Name', kind: 'primary' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role' },
    { key: 'actions', header: 'Actions', kind: 'actions' },
  ];

  readonly filters = computed<FilterGroup[]>(() => [
    {
      key: 'role',
      allLabel: 'All roles',
      value: this.roleFilter(),
      options: [
        { value: 'ADMIN', label: 'Admins' },
        { value: 'USER', label: 'Users' },
      ],
    },
  ]);

  onSearch(value: string) {
    this.search.set(value);
    this.page.set(1);
  }

  onRole(value: string) {
    this.roleFilter.set(value as UserRole | '');
    this.page.set(1);
  }

  async toggleRole(user: User) {
    const role: UserRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const makeAdmin = role === 'ADMIN';
    const ok = await this.confirm.ask({
      title: makeAdmin ? 'Make admin?' : 'Remove admin rights?',
      message: `${user.name} (${user.email}) will ${makeAdmin ? 'get' : 'lose'} full admin access.`,
      confirmLabel: makeAdmin ? 'Make admin' : 'Remove admin',
      tone: makeAdmin ? 'default' : 'danger',
    });
    if (!ok) return;

    this.busyId.set(user.id);
    this.api
      .updateUserRole(user.id, role)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.busyId.set(null);
          this.data.update((d) => ({
            ...d,
            items: d.items.map((u) => (u.id === updated.id ? updated : u)),
          }));
          this.toast.success(
            `${updated.name} is now ${updated.role === 'ADMIN' ? 'an admin' : 'a regular user'}. ` +
              'It applies to their open sessions within 15 minutes.',
          );
        },
        error: (e: unknown) => {
          this.busyId.set(null);
          this.toast.error(errorMessage(e, 'Could not change the role'));
        },
      });
  }
}
