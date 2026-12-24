import { request } from '@/lib/request';
import type { NoteInput } from './schema';

export interface Note {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

interface Page {
  data: Note[];
  meta: { nextCursor: string | null };
}

export async function listNotes(cursor: string | null): Promise<Page> {
  const query = cursor ? `?limit=20&cursor=${encodeURIComponent(cursor)}` : '?limit=20';
  return (await request<Page>(`/v1/notes${query}`)).data;
}

const path = (id: string) => `/v1/notes/${encodeURIComponent(id)}`;

// The etag names the version, so saving can't overwrite a change made on another device.
export async function getNote(id: string) {
  const { data, etag } = await request<Note>(path(id));
  return { note: data, etag };
}

// The API saves a note once per key, however often a weak connection makes the app send it.
export async function createNote(input: NoteInput, key: string): Promise<Note> {
  const headers = { 'Idempotency-Key': key };
  return (await request<Note>('/v1/notes', { method: 'POST', body: input, headers })).data;
}

export async function updateNote(id: string, input: NoteInput, etag: string | null) {
  const headers: Record<string, string> = etag ? { 'If-Match': etag } : {};
  const result = await request<Note>(path(id), { method: 'PATCH', body: input, headers });
  return { note: result.data, etag: result.etag };
}

export async function deleteNote(id: string): Promise<void> {
  await request(path(id), { method: 'DELETE' });
}
