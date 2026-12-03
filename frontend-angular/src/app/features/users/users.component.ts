import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { NgClass } from '@angular/common';
import { catchError, debounceTime, of, switchMap, tap } from 'rxjs';
import { PagedResponse, User, UserRole } from '../../core/models/taskflow.models';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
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
  imports: [NgClass, DataPageComponent, DataTableComponent, DataCellDirective],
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
      @if (notice(); as msg) {
        <div class="alert alert-info" role="status">{{ msg }}</div>
      }
      @if (error(); as msg) {
        <div class="alert alert-error" role="alert">{{ msg }}</div>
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
            <small class="desc">You</small>
          }
        </ng-template>
        <ng-template appCell="email" let-u>
          <span class="muted">{{ u.email }}</span>
        </ng-template>
        <ng-template appCell="role" let-u>
          <span class="badge" [ngClass]="u.role === 'ADMIN' ? 'badge-MEDIUM' : 'badge-LOW'">
            {{ u.role === 'ADMIN' ? 'Admin' : 'User' }}
          </span>
        </ng-template>
        <ng-template appCell="actions" let-u>
          @if (u.id !== auth.userId()) {
            <button
              class="btn btn-sm"
              [ngClass]="u.role === 'ADMIN' ? 'btn-danger' : 'btn-primary'"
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

  readonly search = signal('');
  readonly roleFilter = signal<UserRole | ''>('');
  readonly page = signal(1);
  readonly data = signal<PagedResponse<User>>(EMPTY);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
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

  constructor() {
    toObservable(
      computed(() => ({
        search: this.search().trim(),
        role: this.roleFilter(),
        page: this.page(),
      })),
    )
      .pipe(
        tap(() => this.loading.set(true)),
        debounceTime(250),
        switchMap((q) =>
          this.api.getUsers({ search: q.search, role: q.role, page: q.page }).pipe(
            catchError((e: HttpErrorResponse) => {
              this.error.set(this.messageOf(e, 'Could not load users'));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        this.loading.set(false);
        if (res) {
          this.error.set(null);
          this.data.set(res);
        }
      });
  }

  onSearch(value: string) {
    this.search.set(value);
    this.page.set(1);
  }

  onRole(value: string) {
    this.roleFilter.set(value as UserRole | '');
    this.page.set(1);
  }

  toggleRole(user: User) {
    const role: UserRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const verb = role === 'ADMIN' ? 'make an admin' : 'remove admin rights from';
    if (!confirm(`Do you want to ${verb} ${user.name} (${user.email})?`)) return;

    this.busyId.set(user.id);
    this.notice.set(null);
    this.error.set(null);
    this.api.updateUserRole(user.id, role).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.data.update((d) => ({
          ...d,
          items: d.items.map((u) => (u.id === updated.id ? updated : u)),
        }));
        this.notice.set(
          `${updated.name} is now ${updated.role === 'ADMIN' ? 'an admin' : 'a regular user'}. ` +
            'It applies to their open sessions within 15 minutes.',
        );
      },
      error: (e: HttpErrorResponse) => {
        this.busyId.set(null);
        this.error.set(this.messageOf(e, 'Could not change the role'));
      },
    });
  }

  private messageOf(e: HttpErrorResponse, fallback: string): string {
    const m = (e.error as { messages?: unknown } | null)?.messages;
    return Array.isArray(m) && m.length ? String(m[0]) : fallback;
  }
}
