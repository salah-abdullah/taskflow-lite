import { describe, expect, it } from 'vitest';
import { BACKEND_URLS, type BackendName } from '../src/backends';
import { createApi } from '../src/client';
import { expectError } from '../src/assertions';

// Not part of `npm test`: it uses up the login budget, so run it alone with
// `npm run test:ratelimit`, and wait a minute before running the main suite again.
const backend = (process.env.BACKEND ?? 'nest') as BackendName;
const api = createApi(BACKEND_URLS[backend]);

describe(`[${backend}] rate limiting`, () => {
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
