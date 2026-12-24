import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { queryClient } from '@/lib/query-client';
import * as api from './api';

export const notesQuery = infiniteQueryOptions({
  queryKey: ['notes', 'list'],
  queryFn: ({ pageParam }) => api.listNotes(pageParam),
  initialPageParam: null as string | null,
  getNextPageParam: (page) => page.meta.nextCursor,
});

export const noteQuery = (id: string) =>
  queryOptions({ queryKey: ['notes', 'one', id], queryFn: () => api.getNote(id) });

export const refreshNotes = () => queryClient.invalidateQueries({ queryKey: notesQuery.queryKey });
