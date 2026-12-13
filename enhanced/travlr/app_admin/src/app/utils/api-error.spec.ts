import { HttpErrorResponse } from '@angular/common/http';
import { getApiErrorMessage } from './api-error';

describe('getApiErrorMessage', () => {
  it('uses the API message', () => {
    expect(getApiErrorMessage(new HttpErrorResponse({ status: 401, error: { message: 'Invalid email or password.' } })))
      .toBe('Invalid email or password.');
  });
  it('joins field-level validation errors', () => {
    const err = new HttpErrorResponse({ status: 400, error: { message: 'Validation failed', errors: { code: 'bad code', image: 'bad image' } } });
    expect(getApiErrorMessage(err)).toBe('bad code. bad image');
  });
  it('explains an unreachable server', () => {
    expect(getApiErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach the server');
  });
  it('falls back for unknown errors', () => {
    expect(getApiErrorMessage('boom', 'fallback')).toBe('fallback');
  });
});
