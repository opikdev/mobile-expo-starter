import { useSyncExternalStore } from 'react';
import { queryClient } from './query-client';
import * as store from './token-store';

type Session = { status: 'loading' | 'signed-out' } | { status: 'signed-in'; token: string };

let session: Session = { status: 'loading' };
const listeners = new Set<() => void>();

function setSession(next: Session) {
  session = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getSession = () => session;
export const useSession = () => useSyncExternalStore(subscribe, getSession, getSession);

export async function restoreSession(): Promise<void> {
  // A phone that can't read its secure storage signs the person out, instead of not opening.
  const token = await store.loadToken().catch(() => null);
  setSession(token ? { status: 'signed-in', token } : { status: 'signed-out' });
}

export async function startSession(token: string): Promise<void> {
  await store.saveToken(token);
  setSession({ status: 'signed-in', token });
}

export async function endSession(): Promise<void> {
  setSession({ status: 'signed-out' });
  // Nothing of this account may show up for the next one.
  queryClient.clear();
  await store.deleteToken();
}
