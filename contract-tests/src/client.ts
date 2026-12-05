export interface Res {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  headers: Headers;
}

export interface CallOptions {
  token?: string;
  body?: unknown;
  /** Extra request headers (e.g. a non-Bearer Authorization). */
  headers?: Record<string, string>;
  /**
   * Wait out a 429 (per-IP budget used up) and try again, up to twice. On by default so the
   * suite stays reliable when it sits close to the 100/min limit; only ratelimit.test turns it off.
   */
  retryOn429?: boolean;
}

export async function call(
  baseUrl: string,
  method: string,
  path: string,
  { token, body, headers, retryOn429 = true }: CallOptions = {},
): Promise<Res> {
  for (let attempt = 0; ; attempt++) {
    const res = await send(baseUrl, method, path, token, body, headers);
    if (res.status !== 429 || !retryOn429 || attempt >= 2) return res;
    const wait = Math.min(Number(res.headers.get('retry-after')) || 61, 65);
    console.warn(`429 on ${method} ${path}, waiting ${wait}s for the rate-limit window...`);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

async function send(
  baseUrl: string,
  method: string,
  path: string,
  token: string | undefined,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<Res> {
  const headers: Record<string, string> = { ...extraHeaders };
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

/** Bound to one backend so tests read `api.get('/projects', token)`. */
export function createApi(baseUrl: string, { retryOn429 = true } = {}) {
  return {
    baseUrl,
    get: (path: string, token?: string) => call(baseUrl, 'GET', path, { token, retryOn429 }),
    post: (path: string, body?: unknown, token?: string) =>
      call(baseUrl, 'POST', path, { token, body, retryOn429 }),
    patch: (path: string, body: unknown, token?: string) =>
      call(baseUrl, 'PATCH', path, { token, body, retryOn429 }),
    delete: (path: string, token?: string) =>
      call(baseUrl, 'DELETE', path, { token, retryOn429 }),
  };
}
export type Api = ReturnType<typeof createApi>;

export const uniqueEmail = (tag: string) =>
  `ct-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

export const PASSWORD = 'Password123!';
