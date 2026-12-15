import {
  DestroyRef,
  computed,
  effect,
  inject,
  Injectable,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { httpResource } from '@angular/common/http';
import { catchError, debounceTime, distinctUntilChanged, map, Observable, of, tap } from 'rxjs';
import { errorMessage } from '../../core/http/error-message';
import { PagedResponse, Task, TaskPriority, TaskStatus } from '../../core/models/taskflow.models';
import { ApiService } from '../../core/services/api.service';
import { RuntimeConfigService } from '../../core/services/runtime-config.service';
import { ToastService } from '../../core/services/toast.service';
import { ProjectsStore } from '../projects/projects.store';

export type ViewMode = 'list' | 'board';
export const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

/** Kanban data: the loaded cards of each column and how many exist on the server. */
export interface Board {
  columns: Record<TaskStatus, Task[]>;
  totals: Record<TaskStatus, number>;
}

const PAGE_SIZE = 10;
const BOARD_LIMIT = 100;
const VIEW_KEY = 'taskflow_view';

const EMPTY_LIST: PagedResponse<Task> = {
  items: [],
  page: 1,
  limit: PAGE_SIZE,
  totalItems: 0,
  totalPages: 1,
};
const EMPTY_BOARD: Board = {
  columns: { TODO: [], IN_PROGRESS: [], DONE: [] },
  totals: { TODO: 0, IN_PROGRESS: 0, DONE: 0 },
};

/**
 * State of the tasks page. Filters are writable signals; the list and the three board columns are
 * `httpResource`s that refetch by themselves when a filter changes (the previous request is
 * cancelled, so a stale response can never win). Status moves update the screen first and roll
 * back if the server refuses.
 */
@Injectable()
export class TasksStore {
  private readonly api = inject(ApiService);
  private readonly config = inject(RuntimeConfigService);
  private readonly toast = inject(ToastService);
  private readonly projectsStore = inject(ProjectsStore);
  private readonly destroyRef = inject(DestroyRef);

  // ---- filters ----
  /** null = tasks of all projects. */
  readonly projectId = signal<number | null>(null);
  readonly status = signal<TaskStatus | ''>('');
  readonly priority = signal<TaskPriority | ''>('');
  /** What the user typed (every keystroke). */
  readonly search = signal('');
  /** The trimmed text actually sent, once typing paused. */
  private readonly query = toSignal(
    toObservable(this.search).pipe(
      debounceTime(250),
      map((q) => q.trim()),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  readonly view = signal<ViewMode>(localStorage.getItem(VIEW_KEY) === 'board' ? 'board' : 'list');
  /** Any filter change sends the list back to page 1. */
  readonly page = linkedSignal({
    source: () => [this.projectId(), this.status(), this.priority(), this.query()],
    computation: () => 1,
  });

  // ---- list view (paged, filtered on the server) ----
  private readonly listResource = httpResource<PagedResponse<Task>>(() =>
    this.view() === 'list'
      ? { url: this.tasksUrl(), params: this.params(this.status(), this.page(), PAGE_SIZE) }
      : undefined,
  );
  /** Latest page; keeps showing the previous rows while the next ones load. */
  readonly list = linkedSignal<PagedResponse<Task> | undefined, PagedResponse<Task>>({
    source: () => (this.listResource.hasValue() ? this.listResource.value() : undefined),
    computation: (next, previous) => next ?? previous?.value ?? EMPTY_LIST,
  });
  readonly listLoading = this.listResource.isLoading;

  // ---- board view (one request per column) ----
  private readonly columnResources = {
    TODO: this.columnResource('TODO'),
    IN_PROGRESS: this.columnResource('IN_PROGRESS'),
    DONE: this.columnResource('DONE'),
  };
  readonly board = linkedSignal<Board | undefined, Board>({
    source: () => {
      const r = this.columnResources;
      if (!STATUSES.every((s) => r[s].hasValue())) return undefined;
      const page = (s: TaskStatus) => r[s].value() ?? EMPTY_LIST;
      return {
        columns: {
          TODO: page('TODO').items,
          IN_PROGRESS: page('IN_PROGRESS').items,
          DONE: page('DONE').items,
        },
        totals: {
          TODO: page('TODO').totalItems,
          IN_PROGRESS: page('IN_PROGRESS').totalItems,
          DONE: page('DONE').totalItems,
        },
      };
    },
    computation: (next, previous) => next ?? previous?.value ?? EMPTY_BOARD,
  });
  readonly boardLoading = computed(() => STATUSES.some((s) => this.columnResources[s].isLoading()));

  constructor() {
    // the filtered project is gone (deleted): fall back to all projects
    effect(() => {
      const projects = this.projectsStore.projects();
      const id = this.projectId();
      if (projects && id !== null && !projects.some((p) => p.id === id)) this.projectId.set(null);
    });
    effect(() => {
      const error =
        this.listResource.error() ??
        STATUSES.map((s) => this.columnResources[s].error()).find(Boolean);
      if (error) this.toast.error(errorMessage(error, 'Could not load tasks'));
    });
  }

  // ---- commands ----
  selectProject(id: number | null) {
    this.projectId.set(id);
  }

  setView(view: ViewMode) {
    localStorage.setItem(VIEW_KEY, view);
    this.view.set(view);
  }

  create(
    projectId: number,
    title: string,
    description: string,
    priority: TaskPriority,
  ): Observable<boolean> {
    return this.api
      .createTask(projectId, { title, description: description || undefined, priority })
      .pipe(
        tap(() => {
          this.reloadTasks();
          this.toast.success('Task added');
        }),
        map(() => true),
        catchError((e: unknown) => this.fail(e, 'Could not add the task')),
      );
  }

  update(
    id: number,
    title: string,
    description: string,
    priority: TaskPriority,
  ): Observable<boolean> {
    return this.api.updateTask(id, { title, description, priority }).pipe(
      tap(() => {
        this.reloadTasks();
        this.toast.success('Task updated');
      }),
      map(() => true),
      catchError((e: unknown) => this.fail(e, 'Could not update the task')),
    );
  }

  /** Optimistic: the card moves at once; a refused request puts it back and explains why. */
  moveTask(task: Task, status: TaskStatus) {
    if (task.status === status) return;
    const original = task.status;
    this.setStatusLocally(task.id, status);
    this.api
      .updateTask(task.id, { status })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        // with a status filter the task no longer belongs on this page
        next: () => {
          if (this.view() === 'list' && this.status()) this.reloadTasks();
        },
        error: (e: unknown) => {
          this.setStatusLocally(task.id, original);
          this.reloadTasks(); // restores the server's ordering
          this.toast.error(errorMessage(e, 'Could not update the status'));
        },
      });
  }

  deleteTask(task: Task) {
    this.api
      .deleteTask(task.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          // removed the last item of a later page -> step back instead of showing an empty page
          if (this.view() === 'list' && this.list().items.length === 1 && this.page() > 1) {
            this.page.update((p) => p - 1);
          } else {
            this.reloadTasks();
          }
          this.toast.success('Task deleted');
        },
        error: (e: unknown) => this.toast.error(errorMessage(e, 'Could not delete the task')),
      });
  }

  // ---- internals ----
  private tasksUrl(): string {
    return `${this.config.baseUrl()}/tasks`;
  }

  private params(status: TaskStatus | '', page: number, limit: number) {
    const projectId = this.projectId();
    const priority = this.priority();
    const search = this.query();
    return {
      page,
      limit,
      ...(projectId !== null && { projectId }),
      ...(status && { status }),
      ...(priority && { priority }),
      ...(search && { search }),
    };
  }

  private columnResource(status: TaskStatus) {
    return httpResource<PagedResponse<Task>>(() =>
      this.view() === 'board'
        ? { url: this.tasksUrl(), params: this.params(status, 1, BOARD_LIMIT) }
        : undefined,
    );
  }

  /** Refetches whatever is on screen (resources of the hidden view are idle and ignore it). */
  private reloadTasks() {
    this.listResource.reload();
    STATUSES.forEach((s) => this.columnResources[s].reload());
  }

  private setStatusLocally(id: number, status: TaskStatus) {
    this.list.update((l) => ({
      ...l,
      items: l.items.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
    this.board.update((b) => {
      const from = STATUSES.find((s) => b.columns[s].some((t) => t.id === id));
      const task = from && b.columns[from].find((t) => t.id === id);
      if (!from || !task || from === status) return b;
      return {
        columns: {
          ...b.columns,
          [from]: b.columns[from].filter((t) => t.id !== id),
          [status]: [...b.columns[status], { ...task, status }],
        },
        totals: { ...b.totals, [from]: b.totals[from] - 1, [status]: b.totals[status] + 1 },
      };
    });
  }

  private fail(e: unknown, fallback: string): Observable<boolean> {
    this.toast.error(errorMessage(e, fallback));
    return of(false);
  }
}
