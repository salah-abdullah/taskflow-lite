import type { BackendName } from './backends';

export interface TestUser {
  id: number;
  email: string;
  password: string;
  accessToken: string;
  refreshToken: string;
}

export interface Fixtures {
  backend: BackendName;
  baseUrl: string;
  /** Owner of the data created in the tests. */
  a: TestUser;
  /** A second, unrelated user, used to prove ownership isolation. */
  b: TestUser;
  /**
   * An admin, when ADMIN_EMAIL / ADMIN_PASSWORD are set (the same values the stack was started
   * with, read from the environment or ../.env). Admin tests skip without it.
   */
  admin: TestUser | null;
}

declare module 'vitest' {
  export interface ProvidedContext {
    fixtures: Fixtures;
  }
}
