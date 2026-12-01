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
    }),
  );
  if (reg.status !== 201) {
    throw new Error(`register failed on ${baseUrl}: ${reg.status} ${JSON.stringify(reg.body)}`);
  }
  const login = await withRetryOn429(() =>
    call(baseUrl, 'POST', '/auth/login', { body: { email, password: PASSWORD } }),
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
  project.provide('fixtures', { backend, baseUrl, a, b });
}
