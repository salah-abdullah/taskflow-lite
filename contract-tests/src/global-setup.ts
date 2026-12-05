import { readFileSync } from 'node:fs';
import type { TestProject } from 'vitest/node';
import { BACKEND_URLS, type BackendName } from './backends';
import { PASSWORD, call, uniqueEmail, type Res } from './client';
import type { TestUser } from './fixtures';

/**
 * Registers two users once per backend so test files don't each burn the strict
 * register/login rate limits (5 per minute per IP). If the window is still used up by a
 * previous run, waits for it to reset instead of failing.
 */
async function withRetryOn429(fn: () => Promise<Res>): Promise<Res> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fn();
    if (res.status !== 429) return res;
    const wait = Number(res.headers.get('retry-after')) || 61;
    console.warn(`Rate limited during setup, waiting ${wait}s for the window to reset...`);
    await new Promise((r) => setTimeout(r, Math.min(wait, 65) * 1000));
  }
  throw new Error('Still rate limited after waiting');
}

async function createUser(baseUrl: string, tag: string): Promise<TestUser> {
  const email = uniqueEmail(tag);
  const reg = await withRetryOn429(() =>
    call(baseUrl, 'POST', '/auth/register', {
      body: { name: `CT ${tag}`, email, password: PASSWORD },
      retryOn429: false,
    }),
  );
  if (reg.status !== 201) {
    throw new Error(`register failed on ${baseUrl}: ${reg.status} ${JSON.stringify(reg.body)}`);
  }
  const login = await withRetryOn429(() =>
    call(baseUrl, 'POST', '/auth/login', {
      body: { email, password: PASSWORD },
      retryOn429: false,
    }),
  );
  if (login.status !== 200) {
    throw new Error(`login failed on ${baseUrl}: ${login.status} ${JSON.stringify(login.body)}`);
  }
  return {
    id: reg.body.id,
    email,
    password: PASSWORD,
    accessToken: login.body.accessToken,
    refreshToken: login.body.refreshToken,
  };
}

/** ADMIN_EMAIL / ADMIN_PASSWORD from the environment, else from the repo's .env (as compose reads it). */
function adminCredentials(): { email: string; password: string } | null {
  const fromFile: Record<string, string> = {};
  try {
    for (const line of readFileSync(new URL('../../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
      const m = /^(ADMIN_EMAIL|ADMIN_PASSWORD)=(.*)$/.exec(line.trim());
      if (m) fromFile[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
    }
  } catch {
    // no .env next to the repo root: environment only
  }
  const email = (process.env.ADMIN_EMAIL ?? fromFile.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? fromFile.ADMIN_PASSWORD ?? '';
  return email && password ? { email, password } : null;
}

async function loginAdmin(baseUrl: string): Promise<TestUser | null> {
  const creds = adminCredentials();
  if (!creds) return null;
  const login = await withRetryOn429(() =>
    call(baseUrl, 'POST', '/auth/login', { body: creds, retryOn429: false }),
  );
  if (login.status !== 200) {
    throw new Error(
      `admin login failed on ${baseUrl}: ${login.status}. Start the stack with the same ` +
        'ADMIN_EMAIL / ADMIN_PASSWORD (docker compose up -d).',
    );
  }
  const claims = JSON.parse(
    Buffer.from(login.body.accessToken.split('.')[1], 'base64url').toString('utf8'),
  );
  return {
    id: Number(claims.sub),
    email: creds.email,
    password: creds.password,
    accessToken: login.body.accessToken,
    refreshToken: login.body.refreshToken,
  };
}

export default async function setup(project: TestProject) {
  const backend = project.name as BackendName;
  const baseUrl = BACKEND_URLS[backend];
  if (!baseUrl) throw new Error(`Unknown backend project: ${project.name}`);

  const probe = await fetch(`${baseUrl}/projects`).catch(() => null);
  if (!probe) {
    throw new Error(`${backend} API is not reachable at ${baseUrl}. Run: docker compose up -d`);
  }

  const a = await createUser(baseUrl, `${backend}-a`);
  const b = await createUser(baseUrl, `${backend}-b`);
  const admin = await loginAdmin(baseUrl);
  project.provide('fixtures', { backend, baseUrl, a, b, admin });
}
