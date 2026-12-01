import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { finalize, Observable, shareReplay, tap } from 'rxjs';
import { AuthTokenResponse, LoginRequest, RegisterRequest } from '../models/taskflow.models';
import { RuntimeConfigService } from './runtime-config.service';

const TOKEN_KEY = 'taskflow_token';
const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(RuntimeConfigService);

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private refreshToken: string | null = localStorage.getItem(REFRESH_TOKEN_KEY);
  private refreshInFlight: Observable<AuthTokenResponse> | null = null;

  /** A session exists as long as a refresh token does; an expired access token is renewed on demand. */
  isAuthenticated(): boolean {
    return !!this.token() || !!this.refreshToken;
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
   * concurrent callers must share one request or the second would be treated as a replay.
   */
  refresh(): Observable<AuthTokenResponse> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.http
        .post<AuthTokenResponse>(`${this.config.baseUrl()}/auth/refresh`, {
          refreshToken: this.refreshToken,
        })
        .pipe(
          tap((res) => this.storeTokens(res)),
          finalize(() => (this.refreshInFlight = null)),
          shareReplay(1),
        );
    }
    return this.refreshInFlight;
  }

  hasRefreshToken(): boolean {
    return !!this.refreshToken;
  }

  logout(): void {
    const refreshToken = this.refreshToken;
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
    this.refreshToken = null;
    this.token.set(null);
  }

  private storeTokens(res: AuthTokenResponse): void {
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken);
    this.refreshToken = res.refreshToken;
    this.token.set(res.accessToken);
  }
}
