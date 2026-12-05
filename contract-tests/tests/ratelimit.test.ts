import { describe, expect, it } from 'vitest';
import { BACKEND_URLS, type BackendName } from '../src/backends';
import { PASSWORD, createApi, uniqueEmail } from '../src/client';
import { expectError } from '../src/assertions';

// Not part of `npm test`: it uses up the login budget, so run it alone with
// `npm run test:ratelimit`, and wait a minute before running the main suite again.
const backend = (process.env.BACKEND ?? 'nest') as BackendName;
// This file asserts the 429s themselves, so the client must not wait them out.
const api = createApi(BACKEND_URLS[backend], { retryOn429: false });

describe(`[${backend}] rate limiting`, () => {
  // Lives here because it needs a login and the main suite's budget (5/min) is used up.
  it('rejects a wrong password and an unknown email the same way (401)', async () => {
    const email = uniqueEmail('wrongpw');
    const reg = await api.post('/auth/register', { name: 'Wrong Pw', email, password: PASSWORD });
    expect(reg.status).toBe(201);
    const wrong = await api.post('/auth/login', { email, password: 'Wrong-password-1' });
    const unknown = await api.post('/auth/login', { email: uniqueEmail('nobody'), password: PASSWORD });
    expectError(wrong, 401);
    expectError(unknown, 401);
    expect(wrong.body.messages).toEqual(unknown.body.messages);
  });

  it('allows 5 login attempts per minute per IP, then answers 429 in the standard envelope', async () => {
    const statuses: number[] = [];
    let last;
    for (let i = 0; i < 8; i++) {
      last = await api.post('/auth/login', { email: 'nobody@example.com', password: 'Whatever-123' });
      statuses.push(last.status);
    }

    // The window may be partly used already, so don't pin the exact count of 401s.
    expect(statuses.filter((s) => s === 401).length).toBeLessThanOrEqual(5);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThanOrEqual(3);
    expect(statuses.every((s) => s === 401 || s === 429)).toBe(true);
    // once limited, it stays limited for the rest of the window
    expect(statuses.slice(statuses.indexOf(429)).every((s) => s === 429)).toBe(true);

    expectError(last!, 429);
    expect(last!.body.messages).toEqual(['Too many requests. Try again later.']);
  });
});
