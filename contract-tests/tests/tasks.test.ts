import { beforeAll, describe, expect, inject, it } from 'vitest';
import { createApi } from '../src/client';
import { expectError, expectPage } from '../src/assertions';

const fx = inject('fixtures');
const api = createApi(fx.baseUrl);
const A = fx.a.accessToken;
const B = fx.b.accessToken;

describe(`[${fx.backend}] tasks`, () => {
  let projectId: number;
  let taskId: number;

  beforeAll(async () => {
    const res = await api.post('/projects', { name: 'Task host' }, A);
    expect(res.status).toBe(201);
    projectId = res.body.id;
  });

  it('creates a task with defaults', async () => {
    const res = await api.post(`/projects/${projectId}/tasks`, { title: 'First' }, A);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      title: 'First',
      status: 'TODO',
      priority: 'MEDIUM',
      projectId,
    });
    taskId = res.body.id;
  });

  it('rejects invalid input with 400', async () => {
    const url = `/projects/${projectId}/tasks`;
    expectError(await api.post(url, { title: '  ' }, A), 400);
    expectError(await api.post(url, { title: 'x'.repeat(151) }, A), 400);
    expectError(await api.post(url, { title: 'ok', priority: 'URGENT' }, A), 400);
  });

  it('404 when creating in a missing project', async () => {
    expectError(await api.post('/projects/999999999/tasks', { title: 'Orphan' }, A), 404);
  });

  it('updates a task', async () => {
    const res = await api.patch(`/tasks/${taskId}`, { status: 'IN_PROGRESS', priority: 'HIGH' }, A);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: taskId, title: 'First', status: 'IN_PROGRESS', priority: 'HIGH' });
  });

  it('rejects an invalid status on update with 400', async () => {
    expectError(await api.patch(`/tasks/${taskId}`, { status: 'ARCHIVED' }, A), 400);
  });

  describe('listing, filters and pagination', () => {
    beforeAll(async () => {
      await api.post(`/projects/${projectId}/tasks`, { title: 'Second', priority: 'LOW' }, A);
      const third = await api.post(`/projects/${projectId}/tasks`, { title: 'Third', priority: 'LOW' }, A);
      await api.patch(`/tasks/${third.body.id}`, { status: 'DONE' }, A);
    });

    it('returns the paged envelope', async () => {
      const res = await api.get(`/projects/${projectId}/tasks`, A);
      expectPage(res);
      expect(res.body).toMatchObject({ page: 1, limit: 10, totalItems: 3, totalPages: 1 });
    });

    it('paginates', async () => {
      const res = await api.get(`/projects/${projectId}/tasks?limit=2&page=2`, A);
      expectPage(res);
      expect(res.body).toMatchObject({ page: 2, limit: 2, totalItems: 3, totalPages: 2 });
      expect(res.body.items).toHaveLength(1);
    });

    it('filters by status', async () => {
      const res = await api.get(`/projects/${projectId}/tasks?status=DONE`, A);
      expectPage(res);
      expect(res.body.totalItems).toBe(1);
      expect(res.body.items[0]).toMatchObject({ title: 'Third', status: 'DONE' });
    });

    it('filters by priority and combines filters', async () => {
      const low = await api.get(`/projects/${projectId}/tasks?priority=LOW`, A);
      expect(low.body.totalItems).toBe(2);

      const both = await api.get(`/projects/${projectId}/tasks?priority=LOW&status=TODO`, A);
      expect(both.body.totalItems).toBe(1);
      expect(both.body.items[0].title).toBe('Second');
    });

    it('rejects bad filters and paging with 400', async () => {
      expectError(await api.get(`/projects/${projectId}/tasks?status=NOPE`, A), 400);
      expectError(await api.get(`/projects/${projectId}/tasks?priority=NOPE`, A), 400);
      expectError(await api.get(`/projects/${projectId}/tasks?limit=101`, A), 400);
    });
  });

  describe('ownership: someone else\'s project and tasks look missing', () => {
    it('404 listing tasks of another user\'s project', async () => {
      expectError(await api.get(`/projects/${projectId}/tasks`, B), 404);
    });

    it('404 creating a task in another user\'s project', async () => {
      expectError(await api.post(`/projects/${projectId}/tasks`, { title: 'Sneaky' }, B), 404);
    });

    it('404 updating or deleting another user\'s task, which stays intact', async () => {
      expectError(await api.patch(`/tasks/${taskId}`, { title: 'Hijacked' }, B), 404);
      expectError(await api.delete(`/tasks/${taskId}`, B), 404);

      const res = await api.get(`/projects/${projectId}/tasks?limit=100`, A);
      const task = res.body.items.find((t: { id: number }) => t.id === taskId);
      expect(task).toMatchObject({ title: 'First' });
    });
  });

  describe('delete', () => {
    it('returns 204 and the task is gone', async () => {
      const res = await api.delete(`/tasks/${taskId}`, A);
      expect(res.status).toBe(204);
      expect(res.body).toBeUndefined();
      expectError(await api.patch(`/tasks/${taskId}`, { title: 'Ghost' }, A), 404);
      expectError(await api.delete(`/tasks/${taskId}`, A), 404);
    });

    it('requires authentication', async () => {
      expectError(await api.delete('/tasks/1'), 401);
    });
  });
});
