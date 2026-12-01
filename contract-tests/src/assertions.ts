import { expect } from 'vitest';
import type { Res } from './client';

/**
 * Every error from both backends has the same envelope. Message wording differs between the
 * stacks (class-validator vs Bean Validation), so only the shape and status are compared.
 */
export function expectError(res: Res, status: number) {
  expect(res.status).toBe(status);
  expect(res.body).toMatchObject({
    statusCode: status,
    messages: expect.any(Array),
    path: expect.any(String),
    timestamp: expect.any(String),
  });
  expect(res.body.messages.length).toBeGreaterThan(0);
  for (const m of res.body.messages) expect(typeof m).toBe('string');
}

export function expectPage(res: Res) {
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({
    items: expect.any(Array),
    page: expect.any(Number),
    limit: expect.any(Number),
    totalItems: expect.any(Number),
    totalPages: expect.any(Number),
  });
}
