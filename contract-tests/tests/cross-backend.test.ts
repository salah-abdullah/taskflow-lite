import { describe, expect, inject, it } from 'vitest';
import { BACKEND_URLS, otherBackend } from '../src/backends';
import { createApi } from '../src/client';

// Runs once per backend project: this backend issued the token, the OTHER one consumes it.
// Together the two projects cover both directions (nest -> spring and spring -> nest).
const fx = inject('fixtures');
const here = createApi(fx.baseUrl);
const there = createApi(BACKEND_URLS[otherBackend(fx.backend)]);
const A = fx.a.accessToken;

describe(`[${fx.backend}] tokens and data are shared with ${otherBackend(fx.backend)}`, () => {
  it('a token issued here is accepted by the other backend', async () => {
    const res = await there.get('/projects', A);
    expect(res.status).toBe(200);
  });

  it('data created here is readable there with identical shape (shared database)', async () => {
    const created = await here.post('/projects', { name: 'Shared', description: 'both stacks' }, A);
    expect(created.status).toBe(201);

    const fetched = await there.get(`/projects/${created.body.id}`, A);
    expect(fetched.status).toBe(200);
    expect(fetched.body).toMatchObject({
      id: created.body.id,
      name: 'Shared',
      description: 'both stacks',
      ownerId: fx.a.id,
    });
  });

  it('ownership holds across backends: the other user still gets 404 there', async () => {
    const created = await here.post('/projects', { name: 'Private' }, A);
    const res = await there.get(`/projects/${created.body.id}`, fx.b.accessToken);
    expect(res.status).toBe(404);
  });
});
