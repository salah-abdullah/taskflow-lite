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
}

declare module 'vitest' {
  export interface ProvidedContext {
    fixtures: Fixtures;
  }
}
