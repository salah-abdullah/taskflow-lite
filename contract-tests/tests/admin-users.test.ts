import { describe, expect, inject, it } from 'vitest';
import { createApi } from '../src/client';
import { expectError } from '../src/assertions';

// Needs an admin: start the stack with ADMIN_EMAIL / ADMIN_PASSWORD (see .env.example) and let
// global-setup read the same values. Without them these tests are skipped.
// Budget: Spring counts every non-auth request in one 100/min bucket shared by the whole suite,
// which already uses nearly all of it, so this file makes only 8 such requests (+1 /auth/refresh).
const fx = inject('fixtures');
const api = createApi(fx.baseUrl);
const A = fx.a.accessToken;

function roleOf(token: string) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).role;
}

describe.skipIf(!fx.admin)(`[${fx.backend}] admin user management`, () => {
  // Only read inside tests: describe callbacks also run when the suite is skipped.
  const admin = () => fx.admin!;
  const ADMIN = fx.admin?.accessToken ?? '';

  it('the seeded account is an admin; a regular user gets 403', async () => {
    expect(roleOf(ADMIN)).toBe('ADMIN');
    expectError(await api.get('/users', A), 403);
  });

  it('GET /users lists in the paged shape, filters by role and searches, without credentials', async () => {
    // Search is case-insensitive; combined with the role filter it narrows to exactly user A.
    const res = await api.get(
      `/users?role=USER&search=${encodeURIComponent(fx.a.email.toUpperCase())}`,
      ADMIN,
    );
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, limit: 10, totalItems: 1, totalPages: 1 });
    expect(res.body.items).toEqual([
      { id: fx.a.id, name: expect.any(String), email: fx.a.email.toLowerCase(), role: 'USER' },
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('PATCH /users/:id/role promotes and demotes; a refreshed token carries the new role', async () => {
    try {
      const up = await api.patch(`/users/${fx.b.id}/role`, { role: 'ADMIN' }, ADMIN);
      expect(up.status).toBe(200);
      expect(up.body).toEqual({
        id: fx.b.id,
        name: expect.any(String),
        email: fx.b.email.toLowerCase(),
        role: 'ADMIN',
      });

      // The role travels in the JWT: the old token still says USER, a refreshed one says ADMIN.
      const refreshed = await api.post('/auth/refresh', { refreshToken: fx.b.refreshToken });
      expect(refreshed.status).toBe(200);
      expect(roleOf(refreshed.body.accessToken)).toBe('ADMIN');
      expect((await api.get('/users', refreshed.body.accessToken)).status).toBe(200);
    } finally {
      const down = await api.patch(`/users/${fx.b.id}/role`, { role: 'USER' }, ADMIN);
      expect(down.status).toBe(200);
      expect(down.body.role).toBe('USER');
    }
  });

  it('400 for your own role or an invalid role; 404 for an unknown user', async () => {
    expectError(await api.patch(`/users/${admin().id}/role`, { role: 'USER' }, ADMIN), 400);
    expectError(await api.patch(`/users/${fx.b.id}/role`, { role: 'ROOT' }, ADMIN), 400);
    expectError(await api.patch('/users/999999999/role', { role: 'USER' }, ADMIN), 404);
  });
});
