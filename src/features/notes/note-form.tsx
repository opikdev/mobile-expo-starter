import { Button } from '@/components/button';
import { FormMessage } from '@/components/message';
import { TextField } from '@/components/text-field';
import type { useForm } from '@/lib/use-form';
import type { NoteInput } from './schema';

export function NoteForm({ form }: { form: ReturnType<typeof useForm<NoteInput>> }) {
  return (
    <>
      <FormMessage>{form.message}</FormMessage>
      <TextField label="Title" returnKeyType="done" {...form.field('title')} />
      <TextField label="Note" multiline {...form.field('body')} />
      <Button label="Save" onPress={form.submit} pending={form.pending} />
    </>
  );
}
