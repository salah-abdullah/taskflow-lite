import { describe, expect, inject, it } from 'vitest';
import { createApi } from '../src/client';
import { expectError, expectPage } from '../src/assertions';

const fx = inject('fixtures');
const api = createApi(fx.baseUrl);
const A = fx.a.accessToken;
const B = fx.b.accessToken;

describe(`[${fx.backend}] projects`, () => {
  let projectId: number;

  it('creates a project owned by the caller', async () => {
    const res = await api.post('/projects', { name: 'Alpha', description: 'first' }, A);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      name: 'Alpha',
      description: 'first',
      ownerId: fx.a.id,
    });
    projectId = res.body.id;
  });

  it('rejects a blank name with 400', async () => {
    expectError(await api.post('/projects', { name: '   ' }, A), 400);
  });

  it('rejects a name over 120 chars with 400', async () => {
    expectError(await api.post('/projects', { name: 'x'.repeat(121) }, A), 400);
  });

  it('requires authentication', async () => {
    expectError(await api.post('/projects', { name: 'Nope' }), 401);
  });

  it('gets a project by id', async () => {
    const res = await api.get(`/projects/${projectId}`, A);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: projectId, name: 'Alpha', ownerId: fx.a.id });
  });

  it('updates a project', async () => {
    const res = await api.patch(`/projects/${projectId}`, { name: 'Alpha 2' }, A);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: projectId, name: 'Alpha 2', description: 'first' });
  });

  it('404 for a missing project, 400 for a non-numeric id', async () => {
    expectError(await api.get('/projects/999999999', A), 404);
    expectError(await api.get('/projects/abc', A), 400);
  });

  describe('listing and pagination', () => {
    it('returns the paged envelope with defaults', async () => {
      const res = await api.get('/projects', A);
      expectPage(res);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(10);
      expect(res.body.items[0]).toMatchObject({ id: expect.any(Number), ownerId: fx.a.id });
    });

    it('honours page and limit and computes totals', async () => {
      // other test files may have created projects for this user already
      const before = (await api.get('/projects', A)).body.totalItems as number;
      await api.post('/projects', { name: 'Beta' }, A);
      await api.post('/projects', { name: 'Gamma' }, A);
      const total = before + 2;

      const res = await api.get('/projects?page=2&limit=1', A);
      expectPage(res);
      expect(res.body).toMatchObject({ page: 2, limit: 1, totalItems: total, totalPages: total });
      expect(res.body.items).toHaveLength(1);
    });

    it('rejects out-of-range paging with 400', async () => {
      expectError(await api.get('/projects?limit=101', A), 400);
      expectError(await api.get('/projects?limit=0', A), 400);
      expectError(await api.get('/projects?page=0', A), 400);
      expectError(await api.get('/projects?page=abc', A), 400);
    });
  });

  describe('ownership: someone else\'s project looks like a missing one', () => {
    it('404 (not 403) on read', async () => {
      expectError(await api.get(`/projects/${projectId}`, B), 404);
    });

    it('404 on update, and the project is unchanged', async () => {
      expectError(await api.patch(`/projects/${projectId}`, { name: 'Hijacked' }, B), 404);
      const res = await api.get(`/projects/${projectId}`, A);
      expect(res.body.name).toBe('Alpha 2');
    });

    it('is absent from the other user\'s list', async () => {
      const res = await api.get('/projects', B);
      expectPage(res);
      expect(res.body.items.find((p: { id: number }) => p.id === projectId)).toBeUndefined();
      expect(res.body.totalItems).toBe(0);
    });
  });
});
