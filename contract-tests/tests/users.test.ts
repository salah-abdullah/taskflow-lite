import { describe, expect, inject, it } from 'vitest';
import { createApi } from '../src/client';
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
});
