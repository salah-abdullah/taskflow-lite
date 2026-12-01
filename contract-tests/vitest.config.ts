import { defineConfig } from 'vitest/config';

const common = { testTimeout: 130_000, hookTimeout: 130_000 };

// One project per backend. The test files are identical; only the project name differs, and
// global-setup reads it to pick the base URL. 
const backendProject = (name: string) => ({
  test: {
    ...common,
    name,
    include: ['tests/*.test.ts'],
    exclude: ['tests/ratelimit.test.ts'],
    globalSetup: ['src/global-setup.ts'],
  },
});

const rateLimitProject = (name: string, backend: string) => ({
  test: {
    ...common,
    name,
    include: ['tests/ratelimit.test.ts'],
    env: { BACKEND: backend },
  },
});

export default defineConfig({
  test: {
    // root-level only: files must not overlap, they share users and the per-IP rate limits
    fileParallelism: false,
    projects: [
      backendProject('nest'),
      backendProject('spring'),
      rateLimitProject('ratelimit-nest', 'nest'),
      rateLimitProject('ratelimit-spring', 'spring'),
    ],
  },
});
