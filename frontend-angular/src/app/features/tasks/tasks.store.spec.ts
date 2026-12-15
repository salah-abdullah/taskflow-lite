import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { Task } from '../../core/models/taskflow.models';
import { ToastService } from '../../core/services/toast.service';
import { ProjectsStore } from '../projects/projects.store';
import { TasksStore } from './tasks.store';

const task = (id: number, status: Task['status']): Task => ({
  id,
  title: `Task ${id}`,
  status,
  priority: 'LOW',
  projectId: 1,
});
const page = (items: Task[]) => ({
  items,
  page: 1,
  limit: 100,
  totalItems: items.length,
  totalPages: 1,
});

describe('TasksStore', () => {
  let store: TasksStore;
  let http: HttpTestingController;

  async function setup(view: 'list' | 'board') {
    localStorage.clear();
    localStorage.setItem('taskflow_view', view);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ProjectsStore, TasksStore],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(TasksStore);
    TestBed.tick(); // resources start their requests in an effect
    http.match((r) => r.url.includes('/projects')).forEach((r) => r.flush(page([])));
  }

  const taskRequests = (status?: string) =>
    http.match(
      (r) =>
        r.method === 'GET' &&
        r.url.includes('/tasks') &&
        (status === undefined || r.params.get('status') === status),
    );

  it('moves a card at once and keeps it when the server accepts', async () => {
    await setup('board');
    const todo = task(1, 'TODO');
    taskRequests('TODO')[0]?.flush(page([todo]));
    taskRequests('IN_PROGRESS')[0]?.flush(page([]));
    taskRequests('DONE')[0]?.flush(page([]));
    await vi.waitFor(() => {
      TestBed.tick();
      expect(store.board().columns.TODO).toHaveLength(1);
    });

    store.moveTask(todo, 'DONE');

    // before any response: already in the new column, counts adjusted
    expect(store.board().columns.TODO).toHaveLength(0);
    expect(store.board().columns.DONE.map((t) => t.id)).toEqual([1]);
    expect(store.board().totals).toMatchObject({ TODO: 0, DONE: 1 });
    const patch = http.expectOne((r) => r.method === 'PATCH');
    expect(patch.request.body).toEqual({ status: 'DONE' });
    patch.flush({ ...todo, status: 'DONE' });
    expect(store.board().columns.DONE).toHaveLength(1);
    http.verify();
  });

  it('rolls the card back and shows the server message when the move is refused', async () => {
    await setup('board');
    const todo = task(1, 'TODO');
    taskRequests('TODO')[0]?.flush(page([todo]));
    taskRequests('IN_PROGRESS')[0]?.flush(page([]));
    taskRequests('DONE')[0]?.flush(page([]));
    await vi.waitFor(() => {
      TestBed.tick();
      expect(store.board().columns.TODO).toHaveLength(1);
    });
    const toast = TestBed.inject(ToastService);

    store.moveTask(todo, 'IN_PROGRESS');
    expect(store.board().columns.IN_PROGRESS).toHaveLength(1);
    http
      .expectOne((r) => r.method === 'PATCH')
      .flush({ messages: ['Task is locked'] }, { status: 403, statusText: 'Forbidden' });

    expect(store.board().columns.TODO.map((t) => t.id)).toEqual([1]);
    expect(store.board().columns.IN_PROGRESS).toHaveLength(0);
    expect(toast.current()).toEqual({ message: 'Task is locked', kind: 'error' });
    taskRequests(); // the rollback refetches the board
  });

  it('updates the list row in place and restores it on failure', async () => {
    await setup('list');
    const row = task(7, 'TODO');
    taskRequests()[0]?.flush(page([row]));
    await vi.waitFor(() => {
      TestBed.tick();
      expect(store.list().items).toHaveLength(1);
    });

    store.moveTask(row, 'DONE');
    expect(store.list().items[0]?.status).toBe('DONE');
    http.expectOne((r) => r.method === 'PATCH').error(new ProgressEvent('error'));

    expect(store.list().items[0]?.status).toBe('TODO');
    taskRequests();
  });

  it('goes back to page 1 when a filter changes', async () => {
    await setup('list');
    taskRequests()[0]?.flush({ ...page([task(1, 'TODO')]), totalPages: 3 });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(store.list().totalPages).toBe(3);
    });
    store.page.set(3);
    expect(store.page()).toBe(3);

    store.priority.set('HIGH');

    expect(store.page()).toBe(1);
    taskRequests();
  });
});
