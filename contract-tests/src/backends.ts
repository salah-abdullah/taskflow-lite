export type BackendName = 'nest' | 'spring';

// Override with NEST_URL / SPRING_URL when the APIs run somewhere else.
export const BACKEND_URLS: Record<BackendName, string> = {
  nest: process.env.NEST_URL ?? 'http://localhost:3000',
  spring: process.env.SPRING_URL ?? 'http://localhost:8080',
};

export const otherBackend = (name: BackendName): BackendName =>
  name === 'nest' ? 'spring' : 'nest';
