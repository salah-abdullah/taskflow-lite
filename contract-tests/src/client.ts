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

/** Bound to one backend so tests read `api.get('/projects', token)`. */
export function createApi(baseUrl: string) {
  return {
    baseUrl,
    get: (path: string, token?: string) => call(baseUrl, 'GET', path, { token }),
    post: (path: string, body?: unknown, token?: string) =>
      call(baseUrl, 'POST', path, { token, body }),
    patch: (path: string, body: unknown, token?: string) =>
      call(baseUrl, 'PATCH', path, { token, body }),
    delete: (path: string, token?: string) => call(baseUrl, 'DELETE', path, { token }),
  };
}
export type Api = ReturnType<typeof createApi>;

export const uniqueEmail = (tag: string) =>
  `ct-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

export const PASSWORD = 'Password123!';
