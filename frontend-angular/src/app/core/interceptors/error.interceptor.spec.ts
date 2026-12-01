import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';
import { RuntimeConfigService } from '../services/runtime-config.service';

const tokens = (n: number) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  tokenType: 'Bearer',
  expiresIn: 900,
});
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('error interceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let auth: AuthService;
  let base: string;
  const navigate = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    navigate.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate } },
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    base = TestBed.inject(RuntimeConfigService).baseUrl();
  });

  afterEach(() => http.verify());

  function signIn() {
    auth.login({ email: 'a@b.c', password: 'x' }).subscribe();
    http.expectOne(`${base}/auth/login`).flush(tokens(1));
  }

  it('attaches the bearer token to protected calls but not to /auth/ calls', () => {
    signIn();
    client.get(`${base}/projects`).subscribe();
    expect(http.expectOne(`${base}/projects`).request.headers.get('Authorization')).toBe(
      'Bearer access-1',
    );
    client.post(`${base}/auth/refresh`, {}).subscribe();
    expect(http.expectOne(`${base}/auth/refresh`).request.headers.has('Authorization')).toBe(false);
  });

  it('refreshes once on 401 and retries with the new token', () => {
    signIn();
    let body: unknown;
    client.get(`${base}/projects`).subscribe((b) => (body = b));

    http.expectOne(`${base}/projects`).flush({}, unauthorized);
    http.expectOne(`${base}/auth/refresh`).flush(tokens(2));
    const retry = http.expectOne(`${base}/projects`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer access-2');
    retry.flush({ ok: true });

    expect(body).toEqual({ ok: true });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('sends several parallel 401s through a single refresh', () => {
    signIn();
    client.get(`${base}/projects`).subscribe();
    client.get(`${base}/tasks`).subscribe();

    http.expectOne(`${base}/projects`).flush({}, unauthorized);
    http.expectOne(`${base}/tasks`).flush({}, unauthorized);
    http.expectOne(`${base}/auth/refresh`).flush(tokens(2)); // a second refresh would fail verify()
    http.expectOne(`${base}/projects`).flush({});
    http.expectOne(`${base}/tasks`).flush({});
  });

  it('ends the session and goes to /login when the refresh is rejected', () => {
    signIn();
    let status = 0;
    client.get(`${base}/projects`).subscribe({ error: (e) => (status = e.status) });

    http.expectOne(`${base}/projects`).flush({}, unauthorized);
    http.expectOne(`${base}/auth/refresh`).flush({}, unauthorized);

    expect(status).toBe(401);
    expect(auth.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('does not try to refresh when there is no refresh token', () => {
    client.get(`${base}/projects`).subscribe({ error: () => {} });
    http.expectOne(`${base}/projects`).flush({}, unauthorized);

    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('passes non-401 errors through untouched', () => {
    signIn();
    let status = 0;
    client.get(`${base}/projects`).subscribe({ error: (e) => (status = e.status) });
    http.expectOne(`${base}/projects`).flush({}, { status: 500, statusText: 'Error' });

    expect(status).toBe(500);
    expect(navigate).not.toHaveBeenCalled();
  });
});
