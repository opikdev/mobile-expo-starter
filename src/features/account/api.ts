import { isProblem } from '@/lib/problem';
import { request } from '@/lib/request';
import { endSession, startSession } from '@/lib/session';
import type { Credentials } from './schema';

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export async function signIn(credentials: Credentials): Promise<void> {
  const { data } = await request<{ token: string }>('/v1/sessions', {
    method: 'POST',
    // The token comes in the answer, for apps that keep it themselves.
    body: { ...credentials, delivery: 'body' },
  });
  await startSession(data.token);
}

export async function signUp(credentials: Credentials): Promise<void> {
  await request('/v1/users', { method: 'POST', body: credentials });
  await signIn(credentials);
}

export async function getUser(): Promise<User> {
  return (await request<User>('/v1/users/me')).data;
}

export async function signOut(): Promise<void> {
  try {
    await request('/v1/sessions/current', { method: 'DELETE' });
  } catch (error) {
    // Already ended is fine. When the API can't be reached, its copy ends by itself later.
    if (!isProblem(error, 'unauthorized')) console.warn('Ending the session failed:', error);
  }
  await endSession();
}

export async function deleteAccount(password: string): Promise<void> {
  await request('/v1/users/me', { method: 'DELETE', body: { password } });
  await endSession();
}
