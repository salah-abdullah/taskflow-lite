/**
 * Security settings read from the environment. Mirrors `config/SecurityProperties` + `JwtService`
 * in the Spring API: same variable names, same defaults, same validation.
 */

const MIN_SECRET_BYTES = 32;

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'JWT_SECRET is not set. Generate one with `openssl rand -base64 48` and put it in .env.',
    );
  }
  if (Buffer.byteLength(secret, 'utf8') < MIN_SECRET_BYTES) {
    throw new Error(`JWT_SECRET must be at least ${MIN_SECRET_BYTES} bytes long.`);
  }
  if (secret.startsWith('change-this')) {
    throw new Error('JWT_SECRET is still the example placeholder. Generate a real secret.');
  }
  return secret;
}

function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return value;
}

export const accessTokenTtlSeconds = () => positiveInt('ACCESS_TOKEN_TTL_MINUTES', 15) * 60;
export const refreshTokenTtlMs = () =>
  positiveInt('REFRESH_TOKEN_TTL_DAYS', 7) * 24 * 60 * 60 * 1000;
