import { HttpErrorResponse } from '@angular/common/http';

/**
 * Turns an HTTP failure into a message that is safe and useful to show a person.
 * Field-level validation errors from the API are joined into one sentence.
 */
export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (error.status === 0) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  const body = error.error as { message?: string; errors?: Record<string, string> } | null;
  if (body?.errors) {
    return Object.values(body.errors).join('. ');
  }
  return body?.message || fallback;
}
