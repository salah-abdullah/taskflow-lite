import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { defer, finalize, Observable, of, shareReplay, tap } from 'rxjs';
import {
  AuthTokenResponse,
  LoginRequest,
  RegisterRequest,
  UserRole,
} from '../models/taskflow.models';
import { RuntimeConfigService } from './runtime-config.service';

const TOKEN_KEY = 'taskflow_token';
const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';
const REFRESH_LOCK = 'taskflow-refresh';

interface TokenClaims {
  sub?: string;
  role?: UserRole;
}

function decodeClaims(token: string | null): TokenClaims | null {
  try {
    const payload = token?.split('.')[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='))) as TokenClaims;
  } catch {
    return null;
  }
}

/**
 * Session state. localStorage is the single source of truth and is shared by every tab, so the
 * signals below are mirrors that a `storage` event refreshes: a login, refresh or logout in one
 * tab shows up in all the others.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(RuntimeConfigService);

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly refreshTokenSignal = signal<string | null>(
    localStorage.getItem(REFRESH_TOKEN_KEY),
  );
  /** Claims of the current access token (display only: the APIs verify the signature). */
  private readonly claims = computed(() => decodeClaims(this.token()));
  readonly userId = computed(() => {
    const sub = Number(this.claims()?.sub);
    return Number.isFinite(sub) ? sub : null;
  });
  readonly role = computed<UserRole | null>(() => this.claims()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  /** Reactive: becomes false when this or another tab ends the session. */
  readonly signedIn = computed(() => !!this.token() || !!this.refreshTokenSignal());
  private refreshInFlight: Observable<AuthTokenResponse> | null = null;

  constructor() {
    window.addEventListener('storage', (e) => {
      // key === null: the whole storage was cleared
      if (e.key === null || e.key === TOKEN_KEY || e.key === REFRESH_TOKEN_KEY)
        this.syncFromStorage();
    });
  }

  /** A session exists as long as a refresh token does; an expired access token is renewed on demand. */
  isAuthenticated(): boolean {
    return this.signedIn();
  }

  register(payload: RegisterRequest) {
    return this.http.post(`${this.config.baseUrl()}/auth/register`, payload);
  }

  login(payload: LoginRequest) {
    return this.http
      .post<AuthTokenResponse>(`${this.config.baseUrl()}/auth/login`, payload)
      .pipe(tap((res) => this.storeTokens(res)));
  }

  /**
   * Exchanges the refresh token for a new pair. Refresh tokens rotate (each is single-use), so
   * concurrent callers must share one request or the second would be treated as a replay:
   * - inside this tab by sharing the in-flight observable,
   * - across tabs by a Web Lock, plus a re-check of storage once the lock is held (if another tab
   *   already rotated the token, its result is used instead of sending the stale one).
   */
  refresh(): Observable<AuthTokenResponse> {
    if (!this.refreshInFlight) {
      const used = this.storedRefreshToken();
      this.refreshInFlight = this.withRefreshLock(() => {
        const current = this.storedRefreshToken();
        const access = localStorage.getItem(TOKEN_KEY);
        if (current && access && current !== used) {
          this.syncFromStorage();
          return of<AuthTokenResponse>({
            accessToken: access,
            refreshToken: current,
            tokenType: 'Bearer',
            expiresIn: 0,
          });
        }
        return this.http
          .post<AuthTokenResponse>(`${this.config.baseUrl()}/auth/refresh`, {
            refreshToken: current,
          })
          .pipe(tap((res) => this.storeTokens(res)));
      }).pipe(
        finalize(() => (this.refreshInFlight = null)),
        shareReplay(1),
      );
    }
    return this.refreshInFlight;
  }

  hasRefreshToken(): boolean {
    return !!this.storedRefreshToken();
  }

  logout(): void {
    const refreshToken = this.storedRefreshToken();
    this.clearTokens();
    if (refreshToken) {
      // Best effort: revoke the session server-side; the local session is already gone.
      this.http
        .post(`${this.config.baseUrl()}/auth/logout`, { refreshToken })
        .subscribe({ error: () => {} });
    }
  }

  /** Clears local state only (used when the refresh token itself was rejected). */
  clearTokens(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    this.syncFromStorage();
  }

  private storedRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private storeTokens(res: AuthTokenResponse): void {
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken);
    this.syncFromStorage();
  }

  private syncFromStorage(): void {
    this.token.set(localStorage.getItem(TOKEN_KEY));
    this.refreshTokenSignal.set(this.storedRefreshToken());
  }

  /** Runs `work` while holding a cross-tab lock; without the Web Locks API it just runs. */
  private withRefreshLock<T>(work: () => Observable<T>): Observable<T> {
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
    if (!locks) return defer(work);
    return new Observable<T>((subscriber) => {
      let release: () => void = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      void locks.request(REFRESH_LOCK, async () => {
        const inner = defer(work).subscribe({
          next: (v) => subscriber.next(v),
          error: (e: unknown) => {
            subscriber.error(e);
            release();
          },
          complete: () => {
            subscriber.complete();
            release();
          },
        });
        await held;
        inner.unsubscribe();
      });
      return () => release();
    });
  }
}
