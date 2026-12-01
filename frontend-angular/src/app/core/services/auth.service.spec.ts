import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { RuntimeConfigService } from './runtime-config.service';

const tokens = (n: number) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  tokenType: 'Bearer',
  expiresIn: 900,
});

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let base: string;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    base = TestBed.inject(RuntimeConfigService).baseUrl();
  });

  afterEach(() => http.verify());

  function signIn() {
    auth.login({ email: 'a@b.c', password: 'x' }).subscribe();
    http.expectOne(`${base}/auth/login`).flush(tokens(1));
  }

  it('stores both tokens on login', () => {
    signIn();

    expect(auth.token()).toBe('access-1');
    expect(auth.isAuthenticated()).toBe(true);
    expect(localStorage.getItem('taskflow_refresh_token')).toBe('refresh-1');
  });

  it('shares one request between concurrent refreshes', () => {
    signIn();

    const results: string[] = [];
    auth.refresh().subscribe((r) => results.push(r.accessToken));
    auth.refresh().subscribe((r) => results.push(r.accessToken));

    const req = http.expectOne(`${base}/auth/refresh`); // fails if a second request was sent
    expect(req.request.body).toEqual({ refreshToken: 'refresh-1' });
    req.flush(tokens(2));

    expect(results).toEqual(['access-2', 'access-2']);
    expect(localStorage.getItem('taskflow_refresh_token')).toBe('refresh-2');
  });

  it('allows a new refresh after the previous one finished', () => {
    signIn();

    auth.refresh().subscribe();
    http.expectOne(`${base}/auth/refresh`).flush(tokens(2));
    auth.refresh().subscribe();
    const req = http.expectOne(`${base}/auth/refresh`);
    expect(req.request.body).toEqual({ refreshToken: 'refresh-2' });
    req.flush(tokens(3));
  });

  it('logout clears the session locally and revokes it server-side', () => {
    signIn();

    auth.logout();

    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('taskflow_token')).toBeNull();
    const req = http.expectOne(`${base}/auth/logout`);
    expect(req.request.body).toEqual({ refreshToken: 'refresh-1' });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('logout stays local-only when the revoke call fails', () => {
    signIn();

    auth.logout();
    http.expectOne(`${base}/auth/logout`).flush('boom', { status: 500, statusText: 'Error' });

    expect(auth.isAuthenticated()).toBe(false);
  });
});
