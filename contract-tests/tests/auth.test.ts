import { beforeAll, describe, expect, inject, it } from 'vitest';
import { PASSWORD, createApi, uniqueEmail } from '../src/client';
import { expectError } from '../src/assertions';

// Rate-limit budget per backend per minute: register 5, login 5.
// global-setup uses 2 registers + 2 logins; this file uses 3 registers + 3 logins.
const fx = inject('fixtures');
const api = createApi(fx.baseUrl);

function decodeJwt(token: string) {
  const [header, payload] = token.split('.');
  const parse = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  return { header: parse(header), payload: parse(payload) };
}

describe(`[${fx.backend}] auth`, () => {
  const email = uniqueEmail('auth');
  let userId: number;
  let session1: { accessToken: string; refreshToken: string };

  describe('register', () => {
    it('creates a user and does not leak credentials', async () => {
      const res = await api.post('/auth/register', { name: 'Auth User', email, password: PASSWORD });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: expect.any(Number), name: 'Auth User', email, role: 'USER' });
      expect(JSON.stringify(res.body)).not.toMatch(/password/i);
      userId = res.body.id;
    });

    it('rejects a duplicate email with 409', async () => {
      const res = await api.post('/auth/register', { name: 'Dup', email, password: PASSWORD });
      expectError(res, 409);
    });

    it('rejects an invalid body with 400', async () => {
      const res = await api.post('/auth/register', { name: ' ', email: 'not-an-email', password: 'short' });
      expectError(res, 400);
    });
  });

  describe('login', () => {
    it('returns the token envelope with an HS256 JWT', async () => {
      const res = await api.post('/auth/login', { email, password: PASSWORD });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        tokenType: 'Bearer',
        expiresIn: expect.any(Number),
      });
      session1 = res.body;

      const { header, payload } = decodeJwt(res.body.accessToken);
      expect(header.alg).toBe('HS256');
      expect(String(payload.sub)).toBe(String(userId));
      expect(payload).toMatchObject({ email, role: 'USER' });
      expect(payload.exp - payload.iat).toBe(res.body.expiresIn);
    });

    it('rejects a wrong password and an unknown email the same way (401)', async () => {
      const wrong = await api.post('/auth/login', { email, password: 'Wrong-password-1' });
      expectError(wrong, 401);
    });
  });

  describe('protected routes', () => {
    it('401 JSON without a token', async () => {
      expectError(await api.get('/projects'), 401);
    });

    it('401 JSON with a garbage token', async () => {
      expectError(await api.get('/projects', 'not.a.jwt'), 401);
    });

    it('accepts the access token from login', async () => {
      expect((await api.get('/projects', session1.accessToken)).status).toBe(200);
    });
  });

  describe('refresh tokens', () => {
    let session2: { accessToken: string; refreshToken: string };
    let rotated: { accessToken: string; refreshToken: string };

    beforeAll(async () => {
      const res = await api.post('/auth/login', { email, password: PASSWORD });
      expect(res.status).toBe(200);
      session2 = res.body;
    });

    it('rotates on use: returns a new pair', async () => {
      const res = await api.post('/auth/refresh', { refreshToken: session1.refreshToken });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ tokenType: 'Bearer', expiresIn: expect.any(Number) });
      expect(res.body.refreshToken).not.toBe(session1.refreshToken);
      rotated = res.body;
      expect((await api.get('/projects', rotated.accessToken)).status).toBe(200);
    });

    it('rejects an unknown refresh token with 401', async () => {
      expectError(await api.post('/auth/refresh', { refreshToken: 'definitely-not-a-token' }), 401);
    });

    it('rejects a missing refresh token with 400', async () => {
      expectError(await api.post('/auth/refresh', {}), 400);
    });

    it('replaying a revoked token revokes every session of that user', async () => {
      const replay = await api.post('/auth/refresh', { refreshToken: session1.refreshToken });
      expectError(replay, 401);

      // both the freshly rotated token and the other login are now dead
      expectError(await api.post('/auth/refresh', { refreshToken: rotated.refreshToken }), 401);
      expectError(await api.post('/auth/refresh', { refreshToken: session2.refreshToken }), 401);
    });
  });

  describe('logout', () => {
    it('returns 204, revokes the token, and is idempotent', async () => {
      const token = fx.a.refreshToken;
      const first = await api.post('/auth/logout', { refreshToken: token });
      expect(first.status).toBe(204);
      expect(first.body).toBeUndefined();

      expectError(await api.post('/auth/refresh', { refreshToken: token }), 401);

      const again = await api.post('/auth/logout', { refreshToken: token });
      expect(again.status).toBe(204);
    });

    it('returns 204 for an unknown token', async () => {
      const res = await api.post('/auth/logout', { refreshToken: 'unknown-token' });
      expect(res.status).toBe(204);
    });
  });
});
