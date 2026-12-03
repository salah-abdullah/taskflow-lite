export interface Res {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  headers: Headers;
}

export interface CallOptions {
  token?: string;
  body?: unknown;
}

export async function call(
  baseUrl: string,
  method: string,
  path: string,
  { token, body }: CallOptions = {},
): Promise<Res> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: unknown = undefined;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  return { status: res.status, body: parsed, headers: res.headers };
}

/**
 * The general budget is 100 requests/min per IP, and a full run sends more than that to one
 * backend. When a non-auth request is limited, wait for the window and retry instead of failing
 * a test that has nothing to do with rate limiting. /auth/* is never retried: those budgets are
 * tested on purpose (auth.test.ts, ratelimit.test.ts).
 */
async function callWithBudget(
  baseUrl: string,
  method: string,
  path: string,
  opts: CallOptions,
): Promise<Res> {
  let res = await call(baseUrl, method, path, opts);
  for (
    let attempt = 0;
    attempt < 2 && res.status === 429 && !path.startsWith('/auth/');
    attempt++
  ) {
    const wait = Math.min(Number(res.headers.get('retry-after')) || 5, 65);
    await new Promise((r) => setTimeout(r, wait * 1000));
    res = await call(baseUrl, method, path, opts);
  }
  return res;
}

/** Bound to one backend so tests read `api.get('/projects', token)`. */
export function createApi(baseUrl: string) {
  return {
    baseUrl,
    get: (path: string, token?: string) => callWithBudget(baseUrl, 'GET', path, { token }),
    post: (path: string, body?: unknown, token?: string) =>
      callWithBudget(baseUrl, 'POST', path, { token, body }),
    patch: (path: string, body: unknown, token?: string) =>
      callWithBudget(baseUrl, 'PATCH', path, { token, body }),
    delete: (path: string, token?: string) => callWithBudget(baseUrl, 'DELETE', path, { token }),
  };
}
export type Api = ReturnType<typeof createApi>;

export const uniqueEmail = (tag: string) =>
  `ct-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

export const PASSWORD = 'Password123!';
