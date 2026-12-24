import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/button';
import { FormScreen } from '@/components/form-screen';
import { FormMessage, LoadError, Loading } from '@/components/message';
import { ask } from '@/lib/ask';
import { errorMessage, isProblem } from '@/lib/problem';
import { useForm } from '@/lib/use-form';
import { useLeave } from '@/lib/use-leave';
import * as api from './api';
import { NoteForm } from './note-form';
import { noteQuery, refreshNotes } from './queries';
import { type NoteInput, noteSchema } from './schema';

type Loaded = Awaited<ReturnType<typeof api.getNote>>;

export function EditNote({ id }: { id: string }) {
  // Always loads it again, so people don't start from an old copy.
  const query = useQuery({ ...noteQuery(id), staleTime: 0, gcTime: 0 });
  if (query.isPending) return <Loading label="Loading the note" />;
  if (!query.data) return <LoadError error={query.error} onRetry={query.refetch} />;
  return <Editor id={id} loaded={query.data} />;
}

const inputOf = ({ note }: Loaded): NoteInput => ({ title: note.title, body: note.body });

function Editor({ id, loaded }: { id: string; loaded: Loaded }) {
  // Kept apart from the query, so loading it again in the background can't undo what was typed.
  const [etag, setEtag] = useState(loaded.etag);
  const [deleteError, setDeleteError] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const form = useForm({
    schema: noteSchema,
    initial: inputOf(loaded),
    onSubmit: (input) => save(input, etag),
    onError: resolveConflict,
  });
  const leave = useLeave(form.dirty);

  function finish() {
    refreshNotes();
    leave();
  }

  async function save(input: NoteInput, version: string | null) {
    await api.updateNote(id, input, version);
    finish();
  }

  async function resolveConflict(error: unknown, input: NoteInput): Promise<boolean> {
    if (!isProblem(error, 'version-mismatch')) return false;
    const latest = await api.getNote(id);
    const overwrite = await ask({
      title: 'This note changed on another device',
      message: 'Save your version over it, or load the other version and lose what you typed?',
      confirm: 'Save mine',
      cancel: 'Load the other',
    });
    if (overwrite) await save(input, latest.etag);
    if (overwrite === false) {
      setEtag(latest.etag);
      form.reset(inputOf(latest));
    }
    return true;
  }

  async function remove() {
    const sure = await ask({
      title: 'Delete this note?',
      message: 'You can’t undo this.',
      confirm: 'Delete',
      destructive: true,
    });
    if (!sure) return;
    setDeleting(true);
    try {
      await api.deleteNote(id);
    } catch (error) {
      if (!isProblem(error, 'not-found')) {
        setDeleteError(errorMessage(error));
        setDeleting(false);
        return;
      }
    }
    finish();
  }

  return (
    <FormScreen>
      <NoteForm form={form} />
      <FormMessage>{deleteError}</FormMessage>
      <Button kind="danger" label="Delete note" onPress={remove} pending={deleting} />
    </FormScreen>
  );
}
