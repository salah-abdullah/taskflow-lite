import { inject, Injectable } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  Subject,
  combineLatest,
  forkJoin,
  map,
  of,
  scan,
  shareReplay,
  startWith,
  switchMap,
  tap,
  timer,
  catchError,
  debounceTime,
  distinctUntilChanged,
} from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { Project, Task, TaskPriority, TaskStatus } from '../../core/models/taskflow.models';

export type ViewMode = 'list' | 'board';
export const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

export interface ListState {
  loading: boolean;
  projectId: number | null;
  items: Task[];
  page: number;
  totalPages: number;
  totalItems: number;
}
export interface BoardState {
  loading: boolean;
  projectId: number | null;
  columns: Record<TaskStatus, Task[]>;
}
export interface Stats {
  TODO: number;
  IN_PROGRESS: number;
  DONE: number;
  total: number;
  percent: number;
}

const EMPTY_LIST: ListState = {
  loading: false,
  projectId: null,
  items: [],
  page: 1,
  totalPages: 1,
  totalItems: 0,
};
const EMPTY_BOARD: BoardState = {
  loading: false,
  projectId: null,
  columns: { TODO: [], IN_PROGRESS: [], DONE: [] },
};
const EMPTY_STATS: Stats = { TODO: 0, IN_PROGRESS: 0, DONE: 0, total: 0, percent: 0 };
const VIEW_KEY = 'taskflow_view';

/**
 * Reactive state for the dashboard. User intent lives in BehaviorSubjects (the "inputs");
 * everything the template shows is derived from them with RxJS operators.
 * switchMap cancels in-flight requests when a newer intent arrives, so stale responses never win.
 */
@Injectable()
export class DashboardStore {
  private readonly api = inject(ApiService);

  // ---- inputs ----
  readonly selectedId$ = new BehaviorSubject<number | null>(null);
  readonly status$ = new BehaviorSubject<TaskStatus | ''>('');
  readonly priority$ = new BehaviorSubject<TaskPriority | ''>('');
  readonly page$ = new BehaviorSubject(1);
  readonly search$ = new BehaviorSubject('');
  readonly view$ = new BehaviorSubject<ViewMode>(
    localStorage.getItem(VIEW_KEY) === 'board' ? 'board' : 'list',
  );
  private readonly refreshProjects$ = new BehaviorSubject<void>(undefined);
  private readonly refreshTasks$ = new BehaviorSubject<void>(undefined);
  private readonly errors$ = new Subject<string>();

  // ---- toast: show a message, auto-dismiss after 4s (a newer message restarts the timer) ----
  readonly toast$: Observable<string | null> = this.errors$.pipe(
    switchMap((msg) =>
      timer(4000).pipe(
        map((): string | null => null),
        startWith<string | null>(msg),
      ),
    ),
    startWith<string | null>(null),
  );

  // ---- projects ----
  readonly projects$: Observable<Project[]> = this.refreshProjects$.pipe(
    switchMap(() =>
      this.api.getProjects(1, 50).pipe(
        map((res) => res.items),
        catchError(() => this.failWith<Project[]>('Could not load projects', [])),
      ),
    ),
    tap((items) => {
      const current = this.selectedId$.value;
      if (items.length && (current === null || !items.some((p) => p.id === current))) {
        this.selectedId$.next(items[0].id);
      }
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly selectedProject$: Observable<Project | null> = combineLatest([
    this.projects$,
    this.selectedId$,
  ]).pipe(map(([projects, id]) => projects.find((p) => p.id === id) ?? null));

  // ---- stats: true per-status totals from the server (limit=1 -> we only read totalItems) ----
  readonly stats$: Observable<Stats> = combineLatest([this.selectedId$, this.refreshTasks$]).pipe(
    debounceTime(0),
    switchMap(([id]) => {
      if (id === null) return of(EMPTY_STATS);
      return forkJoin(
        STATUSES.map((s) => this.api.getTasks(id, { status: s, page: 1, limit: 1 })),
      ).pipe(
        map(([todo, prog, done]) => {
          const [t, p, d] = [todo.totalItems, prog.totalItems, done.totalItems];
          const total = t + p + d;
          return {
            TODO: t,
            IN_PROGRESS: p,
            DONE: d,
            total,
            percent: total ? Math.round((d / total) * 100) : 0,
          };
        }),
        catchError(() => of(EMPTY_STATS)),
      );
    }),
    startWith(EMPTY_STATS),
  );

  // ---- list view (paged, filtered on the server) ----
  private readonly list$: Observable<ListState> = this.view$.pipe(
    distinctUntilChanged(),
    switchMap((view) => (view === 'list' ? this.listSource() : of(EMPTY_LIST))),
  );

  // ---- board view (one request per column) ----
  private readonly board$: Observable<BoardState> = this.view$.pipe(
    distinctUntilChanged(),
    switchMap((view) => (view === 'board' ? this.boardSource() : of(EMPTY_BOARD))),
  );

  // ---- client-side title search, debounced, applied on top of what is loaded ----
  private readonly query$ = this.search$.pipe(
    debounceTime(250),
    map((q) => q.trim().toLowerCase()),
    distinctUntilChanged(),
    startWith(''),
  );

  readonly visibleList$: Observable<ListState> = combineLatest([this.list$, this.query$]).pipe(
    map(([list, q]) =>
      q ? { ...list, items: list.items.filter((t) => this.matches(t, q)) } : list,
    ),
  );

  readonly visibleBoard$: Observable<BoardState> = combineLatest([this.board$, this.query$]).pipe(
    map(([board, q]) => {
      if (!q) return board;
      const columns = { ...board.columns };
      for (const s of STATUSES) columns[s] = columns[s].filter((t) => this.matches(t, q));
      return { ...board, columns };
    }),
  );

  // ---- commands ----
  selectProject(id: number) {
    this.selectedId$.next(id);
    this.page$.next(1);
  }
  setStatus(status: TaskStatus | '') {
    this.status$.next(status);
    this.page$.next(1);
  }
  setPriority(priority: TaskPriority | '') {
    this.priority$.next(priority);
    this.page$.next(1);
  }
  setPage(page: number) {
    this.page$.next(page);
  }
  setView(view: ViewMode) {
    localStorage.setItem(VIEW_KEY, view);
    this.view$.next(view);
  }

  createProject(name: string, description: string): Observable<boolean> {
    return this.api.createProject({ name, description: description || undefined }).pipe(
      tap((created) => {
        this.refreshProjects$.next();
        this.selectProject(created.id);
      }),
      map(() => true),
      catchError(() => this.failWith('Could not create the project', false)),
    );
  }

  createTask(
    projectId: number,
    title: string,
    description: string,
    priority: TaskPriority,
  ): Observable<boolean> {
    return this.api
      .createTask(projectId, { title, description: description || undefined, priority })
      .pipe(
        tap(() => this.refreshTasks$.next()),
        map(() => true),
        catchError(() => this.failWith('Could not add the task', false)),
      );
  }

  updateProject(id: number, name: string, description: string): Observable<boolean> {
    return this.api.updateProject(id, { name, description }).pipe(
      tap(() => this.refreshProjects$.next()),
      map(() => true),
      catchError(() => this.failWith('Could not update the project', false)),
    );
  }

  updateTask(
    id: number,
    title: string,
    description: string,
    priority: TaskPriority,
  ): Observable<boolean> {
    return this.api.updateTask(id, { title, description, priority }).pipe(
      tap(() => this.refreshTasks$.next()),
      map(() => true),
      catchError(() => this.failWith('Could not update the task', false)),
    );
  }

  moveTask(task: Task, status: TaskStatus) {
    if (task.status === status) return;
    this.api
      .updateTask(task.id, { status })
      .pipe(catchError(() => this.failWith('Could not update the status', null)))
      .subscribe(() => this.refreshTasks$.next());
  }

  deleteTask(task: Task, currentItemCount: number) {
    this.api
      .deleteTask(task.id)
      .pipe(catchError(() => this.failWith('Could not delete the task', null)))
      .subscribe(() => {
        // removed the last item of a later page -> step back so the user isn't left on an empty page
        if (currentItemCount === 1 && this.page$.value > 1) this.page$.next(this.page$.value - 1);
        else this.refreshTasks$.next();
      });
  }

  // ---- internals ----
  private listSource(): Observable<ListState> {
    return combineLatest([
      this.selectedId$,
      this.status$,
      this.priority$,
      this.page$,
      this.refreshTasks$,
    ]).pipe(
      debounceTime(0), // coalesce "reset page + change filter" into one request
      switchMap(([id, status, priority, page]) => {
        if (id === null) return of(EMPTY_LIST);
        const loading: ListState = { ...EMPTY_LIST, loading: true, projectId: id };
        return this.api.getTasks(id, { status, priority, page, limit: 10 }).pipe(
          map((res): ListState => ({
            loading: false,
            projectId: id,
            items: res.items,
            page: res.page,
            totalPages: res.totalPages || 1,
            totalItems: res.totalItems,
          })),
          catchError(() =>
            this.failWith<ListState>('Could not load tasks', { ...EMPTY_LIST, projectId: id }),
          ),
          startWith(loading),
        );
      }),
      // while reloading keep the previous rows (dimmed) unless the project changed
      scan(
        (prev, cur) =>
          cur.loading && prev.projectId === cur.projectId ? { ...prev, loading: true } : cur,
        EMPTY_LIST,
      ),
    );
  }

  private boardSource(): Observable<BoardState> {
    return combineLatest([this.selectedId$, this.priority$, this.refreshTasks$]).pipe(
      debounceTime(0),
      switchMap(([id, priority]) => {
        if (id === null) return of(EMPTY_BOARD);
        const loading: BoardState = { ...EMPTY_BOARD, loading: true, projectId: id };
        return forkJoin(
          STATUSES.map((s) => this.api.getTasks(id, { status: s, priority, page: 1, limit: 100 })),
        ).pipe(
          map(([todo, prog, done]): BoardState => ({
            loading: false,
            projectId: id,
            columns: { TODO: todo.items, IN_PROGRESS: prog.items, DONE: done.items },
          })),
          catchError(() =>
            this.failWith<BoardState>('Could not load tasks', { ...EMPTY_BOARD, projectId: id }),
          ),
          startWith(loading),
        );
      }),
      scan(
        (prev, cur) =>
          cur.loading && prev.projectId === cur.projectId ? { ...prev, loading: true } : cur,
        EMPTY_BOARD,
      ),
    );
  }

  private matches(task: Task, q: string) {
    return (
      task.title.toLowerCase().includes(q) || (task.description ?? '').toLowerCase().includes(q)
    );
  }

  private failWith<T>(message: string, fallback: T): Observable<T> {
    this.errors$.next(message);
    return of(fallback);
  }
}
