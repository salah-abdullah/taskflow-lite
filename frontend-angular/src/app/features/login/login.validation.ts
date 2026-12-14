const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type AuthMode = 'login' | 'register';

export interface AuthValues {
  name: string;
  email: string;
  password: string;
}

export type AuthErrors = Partial<Record<keyof AuthValues, string>>;

/** Mirrors the backend rules (name <= 100, email <= 150, password 8-72 on sign-up). */
export function validateAuth(mode: AuthMode, { name, email, password }: AuthValues): AuthErrors {
  const errs: AuthErrors = {};
  const register = mode === 'register';
  if (register && !name.trim()) errs.name = 'Enter your name.';
  if (!email.trim()) errs.email = 'Enter your email.';
  else if (!EMAIL_RE.test(email.trim())) errs.email = 'Enter a valid email address.';
  if (!password) errs.password = 'Enter your password.';
  else if (register && password.length < 8) errs.password = 'Use at least 8 characters.';
  return errs;
}

/** First message of the API's `{ messages: [...] }` error body, else the fallback. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const messages = (err as { error?: { messages?: unknown } } | null)?.error?.messages;
  const first = Array.isArray(messages) ? messages[0] : undefined;
  return typeof first === 'string' && first ? first : fallback;
}
