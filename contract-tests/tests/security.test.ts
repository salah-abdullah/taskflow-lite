import { createHmac, randomBytes } from 'node:crypto';
import { describe, expect, inject, it } from 'vitest';
import { call, createApi } from '../src/client';
import { expectError } from '../src/assertions';

// Keep this file's request count low: on the Spring API every non-auth request shares one
// per-IP bucket (100/min). It never touches register/login (their 5/min budget is used up).
const fx = inject('fixtures');
const api = createApi(fx.baseUrl);

const b64url = (value: object | Buffer) =>
  Buffer.from(value instanceof Buffer ? value : JSON.stringify(value)).toString('base64url');

/** Builds a JWT with the same claims shape the APIs issue, signed with whatever key we pick. */
function forge(alg: 'HS256' | 'none', key: Buffer | null, role = 'ADMIN') {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url({ alg, typ: 'JWT' });
  const body = b64url({ sub: String(fx.a.id), email: fx.a.email, role, iat: now, exp: now + 600 });
  const signature = key ? createHmac('sha256', key).update(`${head}.${body}`).digest() : null;
  return `${head}.${body}.${signature ? b64url(signature) : ''}`;
}

describe(`[${fx.backend}] security`, () => {
  describe('forged access tokens are rejected with the standard 401', () => {
    it('signed with a different secret', async () => {
      expectError(await api.get('/projects', forge('HS256', randomBytes(48))), 401);
    });

    it('alg "none" (unsigned)', async () => {
      expectError(await api.get('/projects', forge('none', null)), 401);
    });

    it('a real token whose payload was edited to claim ADMIN (signature no longer matches)', async () => {
      const [head, , signature] = fx.a.accessToken.split('.');
      const payload = JSON.parse(
        Buffer.from(fx.a.accessToken.split('.')[1], 'base64url').toString('utf8'),
      );
      const tampered = `${head}.${b64url({ ...payload, role: 'ADMIN' })}.${signature}`;
      expectError(await api.get('/projects', tampered), 401);
    });

    it('a non-Bearer Authorization scheme', async () => {
      const res = await call(fx.baseUrl, 'GET', '/projects', {
        headers: { authorization: `Basic ${Buffer.from('a:b').toString('base64')}` },
      });
      expect(res.status).toBe(401);
    });
  });

  describe('input handling', () => {
    it('rejects fields the client must not control (mass assignment) with 400', async () => {
      const created = await api.post('/projects', { name: 'sec-mass-assignment' }, fx.a.accessToken);
      expect(created.status).toBe(201);
      const res = await api.patch(
        `/projects/${created.body.id}`,
        { name: 'x', ownerId: fx.b.id, id: 1 },
        fx.a.accessToken,
      );
      expectError(res, 400);
      const after = await api.get(`/projects/${created.body.id}`, fx.a.accessToken);
      expect(after.body).toMatchObject({ name: 'sec-mass-assignment', ownerId: fx.a.id });
    });

    it('stores SQL-looking input as plain text (queries are parameterised)', async () => {
      const name = `x'); DROP TABLE projects;--`;
      const created = await api.post('/projects', { name }, fx.a.accessToken);
      expect(created.status).toBe(201);
      const read = await api.get(`/projects/${created.body.id}`, fx.a.accessToken);
      expect(read.body.name).toBe(name);
    });
  });

  describe('response headers', () => {
    it('sends the same hardening headers on both backends and does not advertise the stack', async () => {
      const { headers } = await api.get('/projects');
      expect(headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
      expect(headers.get('content-security-policy')).toContain("default-src 'self'");
      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('x-frame-options')?.toUpperCase()).toBe('DENY');
      expect(headers.get('referrer-policy')).toBe('no-referrer');
      expect(headers.get('strict-transport-security')).toContain('max-age=');
      expect(headers.get('cross-origin-opener-policy')).toBe('same-origin');
      expect(headers.get('cross-origin-resource-policy')).toBe('same-origin');
      expect(headers.get('cache-control')).toContain('no-store');
      expect(headers.get('x-powered-by')).toBeNull();
    });
  });
});
