import { randomUUID } from 'expo-crypto';
import { useRef } from 'react';
import { FormScreen } from '@/components/form-screen';
import { useForm } from '@/lib/use-form';
import { useLeave } from '@/lib/use-leave';
import * as api from './api';
import { NoteForm } from './note-form';
import { refreshNotes } from './queries';
import { type NoteInput, noteSchema } from './schema';

export function NewNote() {
  const attempt = useRef({ text: '', key: '' });

  async function save(input: NoteInput) {
    // The same key while the note stays the same, so trying again can't save it twice.
    const text = JSON.stringify(input);
    if (attempt.current.text !== text) attempt.current = { text, key: randomUUID() };
    await api.createNote(input, attempt.current.key);
    refreshNotes();
    leave();
  }

  const form = useForm({ schema: noteSchema, initial: { title: '', body: '' }, onSubmit: save });
  const leave = useLeave(form.dirty);
  return (
    <FormScreen>
      <NoteForm form={form} />
    </FormScreen>
  );
}
