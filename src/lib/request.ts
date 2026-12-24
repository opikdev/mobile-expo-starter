import { apiUrl } from './api-url';
import { ApiError, OfflineError } from './problem';
import { endSession, getSession } from './session';

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

const timeoutMs = 15_000;

async function send(path: string, { method = 'GET', body, headers }: Options, token?: string) {
  // Phones lose their connection without an error, so give up at some point.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const response = await fetch(`${apiUrl()}${path}`, {
      method,
      signal: abort.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    return { response, text: await response.text() };
  } catch (error) {
    throw new OfflineError('The request failed', { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

function parse(text: string): unknown {
  try {
    return text ? JSON.parse(text) : undefined;
  } catch {
    return undefined;
  }
}

// The only way to call the API. Throws an ApiError or OfflineError when it fails.
export async function request<T>(path: string, options: Options = {}) {
  const session = getSession();
  const token = session.status === 'signed-in' ? session.token : undefined;
  const { response, text } = await send(path, options, token);
  const body = parse(text);
  if (!response.ok) {
    const error = new ApiError(response, body);
    const current = getSession();
    // Not if they signed in again while this request was on its way.
    const isCurrent = current.status === 'signed-in' && current.token === token;
    if (error.type === 'unauthorized' && isCurrent) await endSession();
    throw error;
  }
  return { data: body as T, etag: response.headers.get('ETag') };
}
