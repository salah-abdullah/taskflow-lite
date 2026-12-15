import { HttpErrorResponse } from '@angular/common/http';
import { vi } from 'vitest';
import { errorMessage } from '../http/error-message';
import { ConfirmService } from './confirm.service';
import { ToastService } from './toast.service';

describe('errorMessage', () => {
  const http = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

  it('shows the first server message of a 4xx', () => {
    expect(errorMessage(http(409, { messages: ['Email taken', 'x'] }), 'fallback')).toBe(
      'Email taken',
    );
    expect(errorMessage(http(400, { message: 'Bad' }), 'fallback')).toBe('Bad');
  });

  it('never leaks 5xx details and explains network and rate-limit failures', () => {
    expect(errorMessage(http(500, { messages: ['stack trace'] }), 'fallback')).toBe('fallback');
    expect(errorMessage(http(0, null), 'fallback')).toContain('Cannot reach the server');
    expect(errorMessage(http(429, null), 'fallback')).toContain('Too many requests');
    expect(errorMessage(new Error('x'), 'fallback')).toBe('fallback');
  });
});

describe('ToastService', () => {
  afterEach(() => vi.useRealTimers());

  it('dismisses itself and restarts the timer for a newer toast', () => {
    vi.useFakeTimers();
    const toast = new ToastService();

    toast.success('one');
    vi.advanceTimersByTime(3000);
    toast.error('two');
    vi.advanceTimersByTime(3000);
    expect(toast.current()).toEqual({ message: 'two', kind: 'error' });
    vi.advanceTimersByTime(4000);
    expect(toast.current()).toBeNull();
  });
});

describe('ConfirmService', () => {
  it('resolves with the answer and clears the pending question', async () => {
    const confirm = new ConfirmService();
    const answer = confirm.ask({ title: 'Delete?', message: 'Sure?' });
    expect(confirm.pending()?.options.title).toBe('Delete?');

    confirm.settle(true);

    expect(await answer).toBe(true);
    expect(confirm.pending()).toBeNull();
  });

  it('cancels the open question when a newer one arrives', async () => {
    const confirm = new ConfirmService();
    const first = confirm.ask({ title: 'A', message: '' });
    void confirm.ask({ title: 'B', message: '' });

    expect(await first).toBe(false);
    expect(confirm.pending()?.options.title).toBe('B');
  });
});
