import { describe, expect, inject, it } from 'vitest';
import { createApi, uniqueEmail } from '../src/client';
import { expectError } from '../src/assertions';

const fx = inject('fixtures');
const api = createApi(fx.baseUrl);
const A = fx.a.accessToken;

describe(`[${fx.backend}] users`, () => {
  it('returns the caller profile with stats', async () => {
    const res = await api.get('/users/me', A);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: fx.a.id,
      name: expect.any(String),
      email: expect.any(String),
      role: 'USER',
      stats: {
        projects: expect.any(Number),
        totalTasks: expect.any(Number),
        todo: expect.any(Number),
        inProgress: expect.any(Number),
        done: expect.any(Number),
      },
    });
    const { totalTasks, todo, inProgress, done } = res.body.stats;
    expect(totalTasks).toBe(todo + inProgress + done);
  });

  it('never exposes credentials', async () => {
    const res = await api.get('/users/me', A);
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(res.body).not.toHaveProperty('password_hash');
    expect(res.body).not.toHaveProperty('password');
  });

  it('counts a new project', async () => {
    // Other test files create projects for this user concurrently, so only a lower bound is stable.
    expect((await api.post('/projects', { name: 'Profile host' }, A)).status).toBe(201);
    const res = await api.get('/users/me', A);
    expect(res.body.stats.projects).toBeGreaterThanOrEqual(1);
  });

  it('401 without a token', async () => {
    expectError(await api.get('/users/me'), 401);
  });

  // Every request counts against the 100/min per-IP budget shared by the whole suite, so these
  // tests are deliberately few and each asserts as much as one call allows.
  describe('PATCH /users/me', () => {
    it('updates the name and returns the full profile', async () => {
      const res = await api.patch('/users/me', { name: 'Renamed User' }, A);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: fx.a.id,
        name: 'Renamed User',
        email: fx.a.email.toLowerCase(),
        role: 'USER',
        stats: { projects: expect.any(Number) },
      });
    });

    it('changes the email (lower-cased), rejects a taken one, then restores', async () => {
      const next = uniqueEmail('patch').replace('ct-', 'CT-');
      const changed = await api.patch('/users/me', { email: next }, A);
      expect(changed.status).toBe(200);
      expect(changed.body.email).toBe(next.toLowerCase());

      expectError(await api.patch('/users/me', { email: fx.b.email }, A), 409);

      const restored = await api.patch('/users/me', { email: fx.a.email }, A);
      expect(restored.status).toBe(200);
      expect(restored.body.email).toBe(fx.a.email.toLowerCase());
    });

    it('400 for invalid values and for fields that are not editable', async () => {
      expectError(await api.patch('/users/me', { name: '   ' }, A), 400);
      expectError(await api.patch('/users/me', { email: 'not-an-email' }, A), 400);
      expectError(await api.patch('/users/me', { role: 'ADMIN' }, A), 400);
    });

    it('401 without a token', async () => {
      expectError(await api.patch('/users/me', { name: 'x' }), 401);
    });
  });
});
