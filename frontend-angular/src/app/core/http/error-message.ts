import { HttpErrorResponse } from '@angular/common/http';

interface ErrorBody {
  messages?: unknown;
  message?: unknown;
}

/**
 * Turns an HTTP failure into text for the user. Both backends answer 4xx with a `messages` array
 * (the wording differs between stacks); 5xx details are never shown, only the fallback.
 */
export function errorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return 'Cannot reach the server. Check your connection and try again.';
  if (err.status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (err.status >= 500) return fallback;

  const body = err.error as ErrorBody | null;
  const first = Array.isArray(body?.messages) ? body.messages[0] : body?.message;
  return typeof first === 'string' && first.trim() ? first : fallback;
}
