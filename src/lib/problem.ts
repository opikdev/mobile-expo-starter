import { z } from 'zod';

const problemSchema = z.object({
  type: z.string(),
  detail: z.string().optional(),
  errors: z.array(z.object({ field: z.string(), detail: z.string() })).optional(),
});

export class ApiError extends Error {
  readonly status: number;
  readonly type: string;
  readonly detail: string;
  readonly fieldErrors: Record<string, string>;
  readonly requestId: string | null;
  readonly retryAfter: string | null;

  constructor(response: Response, body: unknown) {
    const problem = problemSchema.safeParse(body).data;
    super(`${response.status} ${problem?.type ?? 'unknown'}`);
    this.name = 'ApiError';
    this.status = response.status;
    this.type = problem?.type.replace('urn:problem:', '') ?? '';
    this.detail = problem?.detail ?? '';
    this.fieldErrors = Object.fromEntries(
      (problem?.errors ?? [])
        .filter(({ field }) => field)
        .map(({ field, detail }) => [field, detail]),
    );
    this.requestId = response.headers.get('X-Request-Id');
    this.retryAfter = response.headers.get('Retry-After');
  }
}

export class OfflineError extends Error {}

export const isProblem = (error: unknown, type: string): error is ApiError =>
  error instanceof ApiError && error.type === type;

const messages: Record<string, string> = {
  'validation-failed': 'Some fields need fixing. Check the messages next to them.',
  'invalid-credentials': 'That email and password don’t match. Check both, then try again.',
  unauthorized: 'Your session ended. Sign in again to continue.',
  'not-found': 'This doesn’t exist, or it was deleted.',
  'version-mismatch': 'This changed on another device again. Save once more to choose.',
  'email-taken': 'An account with this email already exists. Sign in instead.',
};

export function errorMessage(error: unknown): string {
  if (error instanceof OfflineError) {
    return 'Can’t reach the server. Check your connection, then try again.';
  }
  if (!(error instanceof ApiError)) return 'Something went wrong. Try again.';
  if (error.status === 429) {
    return error.retryAfter
      ? `Too many requests. Try again in ${error.retryAfter} seconds.`
      : 'Too many requests. Wait a minute, then try again.';
  }
  const known = messages[error.type];
  if (known) return known;
  const message =
    error.status < 500 && error.detail ? error.detail : 'The server had a problem. Try again.';
  return error.requestId
    ? `${message} If it keeps happening, quote request ID ${error.requestId}.`
    : message;
}
