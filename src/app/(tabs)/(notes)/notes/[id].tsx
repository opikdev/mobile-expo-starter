import { useLocalSearchParams } from 'expo-router';
import { EditNote } from '@/features/notes/edit-note';

export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditNote key={id} id={id} />;
}
