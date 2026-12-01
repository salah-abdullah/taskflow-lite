import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * A 401 on a protected call means the short-lived access token expired: renew it once with the
 * refresh token and retry. If that fails too, the session is over and the user goes to login.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const isAuthCall = req.url.includes('/auth/');

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || isAuthCall) {
        return throwError(() => err);
      }
      if (!auth.hasRefreshToken()) {
        auth.clearTokens();
        router.navigate(['/login']);
        return throwError(() => err);
      }
      return auth.refresh().pipe(
        // This interceptor sits after authInterceptor, so the new token is attached by hand.
        switchMap((res) =>
          next(req.clone({ setHeaders: { Authorization: `Bearer ${res.accessToken}` } })),
        ),
        catchError((refreshErr: unknown) => {
          if (refreshErr instanceof HttpErrorResponse && refreshErr.status === 401) {
            auth.clearTokens();
            router.navigate(['/login']);
          }
          return throwError(() => refreshErr);
        }),
      );
    }),
  );
};
